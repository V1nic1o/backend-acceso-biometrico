import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/db.js';

export class User extends Model {}

User.init({
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  displayName: { type: DataTypes.STRING, allowNull: true },
  passwordHash: { type: DataTypes.STRING, allowNull: true }, // opcional si también soportas password
  // Para flujo WebAuthn no guardas password; puedes dejarlo null
}, {
  sequelize,
  tableName: 'users',
  timestamps: true,
  underscored: true
});