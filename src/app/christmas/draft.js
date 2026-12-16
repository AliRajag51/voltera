"use client";

import { useCatalog } from "@/context/CatalogContext";

/*
 * The Christmas pages can be looked at before (and after) the campaign at
 * /christmas and /christmas/sales, through the link shared with the client. See
 * preview.js for what they show; once the campaign is on, the live ones are "/"
 * and "/sales".
 */
const DRAFT_QUERY = "?preview=client";

/** Where the campaign's own links go: the live pages, or the preview ones. */
export function useCampaignLinks() {
  const { campaignOn } = useCatalog();
  return campaignOn
    ? { home: "/#nine-gifts", sales: "/sales" }
    : { home: `/christmas${DRAFT_QUERY}#nine-gifts`, sales: `/christmas/sales${DRAFT_QUERY}` };
}
