import { Sequelize } from "sequelize";
import "dotenv/config";

const dialect = process.env.DB_DIALECT || "mysql";

const sequelize =
  dialect === "sqlite"
    ? new Sequelize({
        dialect: "sqlite",
        storage: process.env.DB_STORAGE || "./hospital.sqlite",
        logging: false,
      })
    : new Sequelize(
        process.env.DB_NAME || "watan_hospital",
        process.env.DB_USER || "root",
        process.env.DB_PASSWORD || "",
        {
          host: process.env.DB_HOST || "localhost",
          port: Number(process.env.DB_PORT) || 3306,
          dialect,
          logging: process.env.DB_LOGGING === "true" ? console.log : false,
          timezone: process.env.DB_TIMEZONE || "+04:30", // Afghanistan time
          pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
        }
      );

export default sequelize;
