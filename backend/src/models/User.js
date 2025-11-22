// backend/src/models/User.js
const User = sequelize.define('User', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    email: { type: DataTypes.STRING, unique: true, allowNull: false },
    phone: { type: DataTypes.STRING },
    role: { type: DataTypes.ENUM('child', 'parent', 'admin'), defaultValue: 'child' },
    parentId: { type: DataTypes.UUID, references: { model: 'Users', key: 'id' } },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true }
  }, {
    timestamps: true
  });