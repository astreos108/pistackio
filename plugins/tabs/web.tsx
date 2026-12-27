// The page's side: the tabs in the window's title bar, and the hold that draws them stacked.
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Components, componentOf, pageHold } from "@earendil-works/pi-roam/v1/web";
import { HostNeedsSeparateBar, TitleBarView } from "@earendil-works/pi-roam/v1/web/chrome";
import { messages } from "./messages.ts";
import { StackHold } from "./stack.tsx";
import { TitleBarWithTabs } from "./tab-strip.tsx";

export default defineFacet((_host, self) => {
	pageHold(self, StackHold);
	self.contribute(Translations, messages.translations);
	// Tabs need a row of their own at the top of the window, as the Mac app has already.
	self.contribute(HostNeedsSeparateBar, true);
	self.contribute(Components, [componentOf(TitleBarView, TitleBarWithTabs, { replaces: true })]);
});
