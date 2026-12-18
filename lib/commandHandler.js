'use strict';

const commandRegistry = require('./commandRegistry');

module.exports = {
    registerCommand: commandRegistry.registerCommand,
    getCommand: commandRegistry.getCommand,
    getAllCommands: commandRegistry.getAllCommands,
    getCommandsByCategory: commandRegistry.getCommandsByCategory,
    getCommandsByAccess: commandRegistry.getCommandsByAccess,
    unregisterCommand: commandRegistry.unregisterCommand,
    clearCommands: commandRegistry.clearCommands,
    ACCESS_LEVELS: commandRegistry.ACCESS_LEVELS
};
