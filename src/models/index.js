import { User } from './User.js';
import { Authenticator } from './Authenticator.js';

User.hasMany(Authenticator, { foreignKey: 'userId', as: 'authenticators' });
Authenticator.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export { User, Authenticator };