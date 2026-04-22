'use strict';

const LEVELS = { error: 0, warn: 1, info: 2, http: 3, debug: 4 };
const ENV_LEVEL = process.env.NODE_ENV === 'production' ? 'http' : 'debug';

const colorMap = {
  error: '\x1b[31m',  // red
  warn:  '\x1b[33m',  // yellow
  info:  '\x1b[36m',  // cyan
  http:  '\x1b[35m',  // magenta
  debug: '\x1b[37m',  // white
};
const RESET = '\x1b[0m';

const shouldLog = (level) =>
  LEVELS[level] <= LEVELS[ENV_LEVEL];

const format = (level, msg) => {
  const ts    = new Date().toISOString();
  const color = colorMap[level] || '';
  return `${color}[${ts}] [${level.toUpperCase()}] ${msg}${RESET}`;
};

const logger = {};
Object.keys(LEVELS).forEach((level) => {
  logger[level] = (...args) => {
    if (!shouldLog(level)) return;
    const msg = args.map(String).join(' ');
    const out = format(level, msg);
    level === 'error' ? console.error(out) : console.log(out);
  };
});

module.exports = logger;
