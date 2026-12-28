#property strict
#property version   "1.00"
#property description "VZ MT5 Read-Only Bridge - sends account, positions and deal history to the private VIP dashboard."

input string InpIngestToken = ""; // Paste your MT5_INGEST_TOKEN here locally. Never share it.
input string InpEndpoint = "https://www.vzamani1988.ir/api/mt5/ingest";
input int    InpSyncIntervalSeconds = 60;
input int    InpHistoryDays = 3650;          // Import up to the last 10 years of deal history.
input int    InpDealsPerBatch = 100;         // Keep each D1 batch small and reliable.
input int    InpBatchesPerCycle = 3;        // Maximum history batches sent per timer cycle.

int  g_initialCursor = -1;
int  g_initialTotalDeals = 0;
bool g_initialHistoryComplete = false;
int  g_lastTotalDeals = 0;
int  g_pendingCursor = 0;
int  g_pendingEnd = 0;

// JSON string escaping.
string JsonEscape(string value)
{
   StringReplace(value, "\\", "\\\\");
   StringReplace(value, "\"", "\\\"");
   StringReplace(value, "\r", "\\r");
   StringReplace(value, "\n", "\\n");
   StringReplace(value, "\t", "\\t");
   return value;
}

string JsonNumber(const double value, const int digits = 8)
{
   return DoubleToString(value, digits);
}

string IsoUtc(const datetime serverTime)
{
   if(serverTime <= 0)
      return "";

   // Convert broker/server time to UTC using the current server-vs-GMT offset.
   const long offset = (long)(TimeCurrent() - TimeGMT());
   const datetime utcTime = (datetime)((long)serverTime - offset);

   string value = TimeToString(utcTime, TIME_DATE | TIME_SECONDS);
   StringReplace(value, ".", "-");
   StringReplace(value, " ", "T");
   return value + "Z";
}

string PositionTypeName(const long type)
{
   if(type == POSITION_TYPE_BUY)
      return "BUY";
   if(type == POSITION_TYPE_SELL)
      return "SELL";
   return IntegerToString(type);
}

string DealTypeName(const long type)
{
   return EnumToString((ENUM_DEAL_TYPE)type);
}

string DealEntryName(const long entry)
{
   return EnumToString((ENUM_DEAL_ENTRY)entry);
}

string BuildPositionsJson()
{
   string output = "[";
   bool first = true;
   const int total = PositionsTotal();
   const int start = (total > 250 ? total - 250 : 0);

   for(int i = start; i < total; i++)
   {
      const ulong ticket = PositionGetTicket(i);
      if(ticket == 0)
         continue;

      const string symbol = PositionGetString(POSITION_SYMBOL);
      const long type = PositionGetInteger(POSITION_TYPE);
      const double volume = PositionGetDouble(POSITION_VOLUME);
      const double priceOpen = PositionGetDouble(POSITION_PRICE_OPEN);
      const double priceCurrent = PositionGetDouble(POSITION_PRICE_CURRENT);
      const double sl = PositionGetDouble(POSITION_SL);
      const double tp = PositionGetDouble(POSITION_TP);
      const double profit = PositionGetDouble(POSITION_PROFIT);
      const double swap = PositionGetDouble(POSITION_SWAP);
      const datetime opened = (datetime)PositionGetInteger(POSITION_TIME);

      if(!first)
         output += ",";
      first = false;

      output += "{";
      output += "\"ticket\":\"" + StringFormat("%I64u", ticket) + "\",";
      output += "\"symbol\":\"" + JsonEscape(symbol) + "\",";
      output += "\"type\":\"" + PositionTypeName(type) + "\",";
      output += "\"volume\":" + JsonNumber(volume, 4) + ",";
      output += "\"priceOpen\":" + JsonNumber(priceOpen, 8) + ",";
      output += "\"priceCurrent\":" + JsonNumber(priceCurrent, 8) + ",";
      output += "\"sl\":" + JsonNumber(sl, 8) + ",";
      output += "\"tp\":" + JsonNumber(tp, 8) + ",";
      output += "\"profit\":" + JsonNumber(profit, 2) + ",";
      output += "\"swap\":" + JsonNumber(swap, 2) + ",";
      output += "\"commission\":0,";
      output += "\"timeOpen\":\"" + IsoUtc(opened) + "\"";
      output += "}";
   }

   output += "]";
   return output;
}

string BuildDealsJson(const int startIndex,
                      const int endIndex,
                      datetime &fromTime,
                      datetime &toTime)
{
   string output = "[";
   bool first = true;
   fromTime = 0;
   toTime = 0;

   for(int i = startIndex; i < endIndex; i++)
   {
      const ulong ticket = HistoryDealGetTicket(i);
      if(ticket == 0)
         continue;

      const datetime dealTime = (datetime)HistoryDealGetInteger(ticket, DEAL_TIME);
      if(fromTime == 0 || dealTime < fromTime)
         fromTime = dealTime;
      if(toTime == 0 || dealTime > toTime)
         toTime = dealTime;

      const ulong orderTicket = (ulong)HistoryDealGetInteger(ticket, DEAL_ORDER);
      const long positionId = HistoryDealGetInteger(ticket, DEAL_POSITION_ID);
      const string symbol = HistoryDealGetString(ticket, DEAL_SYMBOL);
      const long dealType = HistoryDealGetInteger(ticket, DEAL_TYPE);
      const long dealEntry = HistoryDealGetInteger(ticket, DEAL_ENTRY);
      const double volume = HistoryDealGetDouble(ticket, DEAL_VOLUME);
      const double price = HistoryDealGetDouble(ticket, DEAL_PRICE);
      const double profit = HistoryDealGetDouble(ticket, DEAL_PROFIT);
      const double commission = HistoryDealGetDouble(ticket, DEAL_COMMISSION);
      const double swap = HistoryDealGetDouble(ticket, DEAL_SWAP);
      const double fee = HistoryDealGetDouble(ticket, DEAL_FEE);
      const string comment = HistoryDealGetString(ticket, DEAL_COMMENT);

      if(!first)
         output += ",";
      first = false;

      output += "{";
      output += "\"ticket\":\"" + StringFormat("%I64u", ticket) + "\",";
      output += "\"orderTicket\":\"" + StringFormat("%I64u", orderTicket) + "\",";
      output += "\"positionId\":\"" + StringFormat("%I64d", positionId) + "\",";
      output += "\"symbol\":\"" + JsonEscape(symbol) + "\",";
      output += "\"type\":\"" + JsonEscape(DealTypeName(dealType)) + "\",";
      output += "\"entry\":\"" + JsonEscape(DealEntryName(dealEntry)) + "\",";
      output += "\"volume\":" + JsonNumber(volume, 4) + ",";
      output += "\"price\":" + JsonNumber(price, 8) + ",";
      output += "\"profit\":" + JsonNumber(profit, 2) + ",";
      output += "\"commission\":" + JsonNumber(commission, 2) + ",";
      output += "\"swap\":" + JsonNumber(swap, 2) + ",";
      output += "\"fee\":" + JsonNumber(fee, 2) + ",";
      output += "\"time\":\"" + IsoUtc(dealTime) + "\",";
      output += "\"comment\":\"" + JsonEscape(comment) + "\"";
      output += "}";
   }

   output += "]";
   return output;
}

string BuildPayload(const int dealStart, const int dealEnd)
{
   datetime dealsFrom = 0;
   datetime dealsTo = 0;
   const string dealsJson = BuildDealsJson(dealStart, dealEnd, dealsFrom, dealsTo);

   const long login = AccountInfoInteger(ACCOUNT_LOGIN);
   const string server = AccountInfoString(ACCOUNT_SERVER);
   const string currency = AccountInfoString(ACCOUNT_CURRENCY);
   const long leverage = AccountInfoInteger(ACCOUNT_LEVERAGE);

   string payload = "{";
   payload += "\"version\":1,";
   payload += "\"account\":{";
   payload += "\"login\":\"" + IntegerToString(login) + "\",";
   payload += "\"server\":\"" + JsonEscape(server) + "\",";
   payload += "\"currency\":\"" + JsonEscape(currency) + "\",";
   payload += "\"leverage\":" + IntegerToString(leverage) + ",";
   payload += "\"balance\":" + JsonNumber(AccountInfoDouble(ACCOUNT_BALANCE), 2) + ",";
   payload += "\"equity\":" + JsonNumber(AccountInfoDouble(ACCOUNT_EQUITY), 2) + ",";
   payload += "\"margin\":" + JsonNumber(AccountInfoDouble(ACCOUNT_MARGIN), 2) + ",";
   payload += "\"freeMargin\":" + JsonNumber(AccountInfoDouble(ACCOUNT_MARGIN_FREE), 2) + ",";
   payload += "\"profit\":" + JsonNumber(AccountInfoDouble(ACCOUNT_PROFIT), 2);
   payload += "},";
   payload += "\"positions\":" + BuildPositionsJson() + ",";
   payload += "\"deals\":" + dealsJson + ",";
   payload += "\"sync\":{";
   payload += "\"dealsFrom\":\"" + IsoUtc(dealsFrom) + "\",";
   payload += "\"dealsTo\":\"" + IsoUtc(dealsTo) + "\"";
   payload += "}";
   payload += "}";

   return payload;
}

bool SendPayload(const string payload)
{
   char requestData[];
   char responseData[];
   string responseHeaders;

   const int copied = StringToCharArray(payload, requestData, 0, WHOLE_ARRAY, CP_UTF8);
   if(copied <= 1)
   {
      Print("VZ MT5 Bridge: Could not encode JSON payload.");
      return false;
   }
   ArrayResize(requestData, copied - 1); // Remove the terminating zero byte.

   const string headers =
      "Content-Type: application/json\r\n"
      "Authorization: Bearer " + InpIngestToken + "\r\n";

   ResetLastError();
   const int status = WebRequest("POST",
                                 InpEndpoint,
                                 headers,
                                 15000,
                                 requestData,
                                 responseData,
                                 responseHeaders);

   if(status == -1)
   {
      Print("VZ MT5 Bridge: WebRequest failed. Error=", GetLastError(),
            ". Check the HTTPS URL in Tools > Options > Expert Advisors > Allow WebRequest.");
      return false;
   }

   const string response = CharArrayToString(responseData, 0, -1, CP_UTF8);
   if(status < 200 || status >= 300)
   {
      Print("VZ MT5 Bridge: Server returned HTTP ", status, ". Response: ", response);
      return false;
   }

   Print("VZ MT5 Bridge: Sync successful. HTTP ", status, ". ", response);
   return true;
}

void SyncReadOnly()
{
   if(InpIngestToken == "")
   {
      Print("VZ MT5 Bridge: Set InpIngestToken in the EA inputs. No data was sent.");
      return;
   }

   const datetime now = TimeCurrent();
   const datetime historyStart = now - (datetime)(InpHistoryDays * 86400);
   if(!HistorySelect(historyStart, now))
   {
      Print("VZ MT5 Bridge: HistorySelect failed. Error=", GetLastError());
      return;
   }

   const int totalDeals = HistoryDealsTotal();
   const int batchSize = (int)MathMax(1, MathMin(100, InpDealsPerBatch));
   const int maxBatches = (int)MathMax(1, MathMin(10, InpBatchesPerCycle));
   int sentBatches = 0;
   bool sentAnything = false;

   // First run: import history newest-first in small, repeat-safe batches.
   if(!g_initialHistoryComplete)
   {
      if(g_initialCursor < 0)
      {
         g_initialCursor = totalDeals;
         g_initialTotalDeals = totalDeals;
      }

      while(g_initialCursor > 0 && sentBatches < maxBatches)
      {
         const int start = (int)MathMax(0, g_initialCursor - batchSize);
         const string payload = BuildPayload(start, g_initialCursor);
         if(!SendPayload(payload))
            return;

         g_initialCursor = start;
         sentBatches++;
         sentAnything = true;
      }

      if(g_initialCursor <= 0)
      {
         g_initialHistoryComplete = true;
         g_lastTotalDeals = g_initialTotalDeals;
      }
   }
   else
   {
      // Incremental history: finish any pending range before starting another.
      if(g_pendingEnd == 0 && totalDeals > g_lastTotalDeals)
      {
         g_pendingCursor = g_lastTotalDeals;
         g_pendingEnd = totalDeals;
      }

      while(g_pendingCursor < g_pendingEnd && sentBatches < maxBatches)
      {
         const int endIndex = (int)MathMin(g_pendingEnd, g_pendingCursor + batchSize);
         const string payload = BuildPayload(g_pendingCursor, endIndex);
         if(!SendPayload(payload))
            return;

         g_pendingCursor = endIndex;
         sentBatches++;
         sentAnything = true;
      }

      if(g_pendingEnd > 0 && g_pendingCursor >= g_pendingEnd)
      {
         g_lastTotalDeals = g_pendingEnd;
         g_pendingEnd = 0;
         g_pendingCursor = 0;
      }
   }

   // Always refresh account metrics and open positions, even when there are no new deals.
   if(!sentAnything || (g_initialHistoryComplete && g_pendingEnd == 0))
   {
      if(!SendPayload(BuildPayload(totalDeals, totalDeals)))
         return;
   }
}

void SyncSnapshotOnly()
{
   if(InpIngestToken == "")
   {
      Print("VZ MT5 Bridge: Initial snapshot skipped because InpIngestToken is empty.");
      return;
   }

   const datetime now = TimeCurrent();
   const datetime historyStart = now - (datetime)(InpHistoryDays * 86400);
   if(!HistorySelect(historyStart, now))
   {
      Print("VZ MT5 Bridge: Initial HistorySelect failed. Error=", GetLastError());
      return;
   }

   // Send account metrics and open positions immediately on EA startup.
   // Deal history remains on the existing bounded timer cycle.
   const int totalDeals = HistoryDealsTotal();
   SendPayload(BuildPayload(totalDeals, totalDeals));
}

int OnInit()
{
   if(InpEndpoint == "" || StringFind(InpEndpoint, "https://") != 0)
   {
      Print("VZ MT5 Bridge: The endpoint must be an HTTPS URL.");
      return INIT_PARAMETERS_INCORRECT;
   }

   if(InpSyncIntervalSeconds < 15)
   {
      Print("VZ MT5 Bridge: Use a sync interval of at least 15 seconds.");
      return INIT_PARAMETERS_INCORRECT;
   }

   if(InpIngestToken == "")
      Print("VZ MT5 Bridge: Add your locally stored MT5_INGEST_TOKEN in Inputs before enabling sync.");

   EventSetTimer(InpSyncIntervalSeconds);
   Print("VZ MT5 Bridge initialized in READ-ONLY mode. It does not place, modify, or close trades.");
   SyncSnapshotOnly(); // Immediate first sync whenever MT5 starts or the EA is reloaded.
   return INIT_SUCCEEDED;
}

void OnDeinit(const int reason)
{
   EventKillTimer();
}

void OnTick()
{
   // Intentionally empty. Sync is timer-based and read-only.
}

void OnTimer()
{
   SyncReadOnly();
}