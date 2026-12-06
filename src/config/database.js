import Sequelize from 'sequelize';
import pg from 'pg';

const opciones = {
  dialect: 'postgres',
  dialectModule: pg,
  logging: false
};

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, {
      ...opciones,
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: true
        }
      },
      pool: {
        max: 2,
        min: 0,
        idle: 1000,
        acquire: 30000
      }
    })
  : new Sequelize(
      process.env.DB_NAME || 'almacendb',
      process.env.DB_USER || 'postgres',
      process.env.DB_PASSWORD,
      {
        ...opciones,
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT || 5432)
      }
    );

export default sequelize;