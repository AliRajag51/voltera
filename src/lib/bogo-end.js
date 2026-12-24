/*
 * When the BOGO offer ends, as the client announced it: Dec 31, 11:59 PM
 * Pacific (2027-01-01 07:59 UTC). From that moment the site shows no BOGO at
 * all: the server stops reporting the offer as live (badges, prices, sales
 * list), and every fixed BOGO text is left out of the page it renders, so
 * nothing appears and then disappears. Pages open at that moment refresh
 * themselves (CatalogProvider).
 *
 * The free item itself is WordPress's: its BOGO rule must end too, or the
 * cart keeps adding it.
 */

export const BOGO_ENDS_AT = Date.UTC(2027, 0, 1, 7, 59, 0);
export const BOGO_ENDS_TEXT = "Ends Dec 31, 11:59 PM PT";

export const bogoEnded = (now = Date.now()) => now >= BOGO_ENDS_AT;
