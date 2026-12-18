
'use strict';

let connectionState = 'disconnected';
let reconnectTimer = null;
let reconnectAttempts = 0;

const MAX_RECONNECT_DELAY = 60000;
const BASE_RECONNECT_DELAY = 5000;

function setConnectionState(state) {
    connectionState = state;
}

function getConnectionState() {
    return connectionState;
}

function isConnected() {
    return connectionState === 'connected';
}

function scheduleReconnect(callback) {
    if (reconnectTimer) return false;

    reconnectAttempts++;

    const delay = Math.min(
        BASE_RECONNECT_DELAY * (2 ** (reconnectAttempts - 1)),
        MAX_RECONNECT_DELAY
    );

    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        callback();
    }, delay);

    return delay;
}

function clearReconnect() {
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
}

function resetReconnectAttempts() {
    reconnectAttempts = 0;
}

function getReconnectAttempts() {
    return reconnectAttempts;
}

module.exports = {
    setConnectionState,
    getConnectionState,
    isConnected,
    scheduleReconnect,
    clearReconnect,
    resetReconnectAttempts,
    getReconnectAttempts
};
