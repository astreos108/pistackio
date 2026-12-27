// The look from the page's first frame (a script in its head), the pins on projects, and the limits owners read.
import { defineFacet } from "@earendil-works/pi-roam/v1";
import { admitOwner, PageHeadScripts, serveMarks, serveSelections } from "@earendil-works/pi-roam/v1/server";
import { Limits, PinnedProject, PinnedProjects } from "./contract.ts";
import { HEAD_SCRIPT } from "./head-script.ts";
import { readLimits } from "./read-limits.ts";

export default defineFacet((host, self) => {
	self.contribute(PageHeadScripts, { source: HEAD_SCRIPT, when: "always" });
	serveMarks(host, [PinnedProject]);
	serveSelections(host, [PinnedProjects]);
	host.serve(Limits, () => ({ read: ({ provider, fresh }) => readLimits(provider, fresh) }), { admit: admitOwner });
});
