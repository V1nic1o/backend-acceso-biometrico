import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

export class Authenticator extends Model {}

Authenticator.init({
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  credentialID: { type: DataTypes.BLOB, allowNull: false },       // Buffer
  credentialPublicKey: { type: DataTypes.BLOB, allowNull: false }, // Buffer
  counter: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  transports: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: true },
  credentialDeviceType: { type: DataTypes.STRING, allowNull: true },
  credentialBackedUp: { type: DataTypes.BOOLEAN, allowNull: true }
}, {
  sequelize,
  tableName: 'authenticators',
  timestamps: true,
  underscored: true
});