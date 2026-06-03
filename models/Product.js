const { DataTypes: SequelizeDataTypes } = require('sequelize');
const sequelize = require('../db');

const Product = sequelize.define('Product', {
  id: {
    type: SequelizeDataTypes.UUID,
    defaultValue: SequelizeDataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: SequelizeDataTypes.STRING,
    allowNull: false
  },
  description: {
    type: SequelizeDataTypes.TEXT,
    allowNull: true
  },
  price: {
    type: SequelizeDataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      isDecimal: true,
      min: 0
    }
  },
  imageUrl: {
    type: SequelizeDataTypes.STRING,
    allowNull: true
  },
  category: {
    type: SequelizeDataTypes.STRING,
    allowNull: false
  },
  stock: {
    type: SequelizeDataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      isInt: true,
      min: 0
    }
  }
});

module.exports = Product;
