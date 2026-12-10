import { Link } from "react-router";
import { useTitle } from "@/lib/hooks";

export default function NotFound() {
  useTitle("Not found");
  return (
    <>
      <div className="a-head">
        <div>
          <h1>Page not found</h1>
          <p>This admin page does not exist, or the item was deleted.</p>
        </div>
      </div>
      <Link className="a-btn" to="/">
        Back to the dashboard
      </Link>
    </>
  );
}
