// Rebuild the web graph in one pass after Metro loses track of module IDs.
process.env.EXPO_NO_METRO_LAZY = '1';
process.env.EXPO_NO_BUNDLE_SPLITTING = '1';
const cli = require.resolve('expo/bin/cli');
process.argv = [process.execPath, cli, 'start', '--web', '--localhost', '--clear', ...process.argv.slice(2)];
require(cli);
