import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Empty, PageHead } from "@/components/ui";
import { buttonClass } from "@/lib/ui";

const NotFound = () => (
  <>
    <PageHead title="Page not found" />
    <Empty icon={Compass} title="There's nothing at this address" text="The link may be old or mistyped."><Link to="/" className={buttonClass("main")}>Go to the overview</Link></Empty>
  </>
);
export default NotFound;
