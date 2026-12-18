import Joi from 'joi';
import { mlUnavailable } from './mlClient/mlErrors.js';
import { withTransaction } from './db.js';
import { FORECAST_HORIZON_HARI } from './forecastPeriod.js';
import {
  lockForecast,
  findForecastOrders,
  insertForecastRun,
  insertForecast,
} from './forecast.repo.js';
const forecastSchema = Joi.object({
  model: Joi.string().required(),
  dataSampai: Joi.string().isoDate().required(),
  metrik: Joi.object().required(),
  hasil: Joi.array()
    .min(1)
    .items(
      Joi.object({
        produkId: Joi.string().required(),
        status: Joi.string().valid('ok', 'data_kurang').required(),
        perkiraan: Joi.number().integer().min(0).allow(null).required(),
        bawah: Joi.number().integer().min(0).allow(null),
        atas: Joi.number().integer().min(0).allow(null),
        mae: Joi.number().min(0).allow(null),
        tren: Joi.any(),
      }).unknown(true),
    )
    .required(),
}).unknown(true);
export async function refreshForecast(db, mlClient) {
  return withTransaction(db, async (tx) => {
    await lockForecast(tx);
    const orders = await findForecastOrders(tx);
    const forecast = await mlClient.requestForecast({
      orders,
      horizonHari: FORECAST_HORIZON_HARI,
    });
    if (forecastSchema.validate(forecast, { convert: false }).error)
      throw mlUnavailable();
    const runId = await insertForecastRun(tx, forecast);
    await insertForecast(tx, runId, forecast);
    return { runId, model: forecast.model };
  });
}
