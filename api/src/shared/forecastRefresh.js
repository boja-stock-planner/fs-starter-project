import { withTransaction } from './db.js';
import { FORECAST_HORIZON_HARI } from './forecastPeriod.js';
import {
  lockForecast,
  findForecastOrders,
  insertForecastRun,
  insertForecast,
} from './forecast.repo.js';
export async function refreshForecast(db, mlClient) {
  return withTransaction(db, async (tx) => {
    await lockForecast(tx);
    const orders = await findForecastOrders(tx);
    const forecast = await mlClient.requestForecast({ orders, horizonHari: FORECAST_HORIZON_HARI });
    const runId = await insertForecastRun(tx, forecast);
    await insertForecast(tx, runId, forecast);
    return { runId, model: forecast.model };
  });
}
