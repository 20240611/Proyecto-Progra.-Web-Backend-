import Sequelize from 'sequelize';
import pg from 'pg';

const hostname = process.env.DB_HOST || 'localhost';
const username = process.env.DB_USER || 'postgres';
const password = process.env.DB_PASSWORD || '1234'; //pg4dm1n$
const database = process.env.DB_NAME || 'almacendb'; // créala antes: CREATE DATABASE almacendb;
const port = Number(process.env.DB_PORT || 5432);
const dialect = 'postgres';

const sequelize = new Sequelize(database, username, password, {
  host: hostname,
  port,
  dialect,
  dialectModule: pg,
  logging: false
});

export default sequelize;
