'use strict';
process.env.SW_DAY_SHOTS='1';process.env.SW_SHORT='1';
if(process.argv.length<=2)process.argv.push('folio','moments','inbox','day-print','looks13');
require('./browser.cjs');
