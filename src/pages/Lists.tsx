import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "@/api/client";
import ListEditor from "@/components/ListEditor";
import { Loaded } from "@/components/ui";
import { useTitle } from "@/lib/hooks";

const listsQuery = { queryKey: ["lists"], queryFn: () => unwrap(api.GET("/v1/admin/lists")) } as const;

const dirOptions = [
  { value: "export", label: "Export" },
  { value: "import", label: "Import" },
];

export default function ListsPage() {
  useTitle("Origins, tea & FAQ");
  // the editors keep their own rows, so they load once and are not replaced by refetches
  const q = useQuery({ ...listsQuery, staleTime: Infinity, refetchOnWindowFocus: false });
  return (
    <>
      <div className="a-head">
        <div>
          <h1>Origins, tea &amp; FAQ</h1>
          <p>The tables and questions shown on the home page. Reorder with the arrows; save each section when done.</p>
        </div>
      </div>
      <Loaded q={q}>
        {({ origins, teaGrades, faqs }) => (
          <div className="a-stack">
            <section className="a-card" id="origins">
              <div className="a-card__head">
                <h2>Coffee origins</h2>
                <p>Coffee section table, and the Washed / Natural lists in the menu</p>
              </div>
              <ListEditor
                kind="origins"
                template="1fr 1fr 1fr .7fr 1.4fr"
                initialRows={origins.map(({ name, process, altitude, grades, profile }) => ({ name, process, altitude, grades, profile }))}
                newRow={{ name: "", process: "Washed", altitude: "", grades: "", profile: "" }}
                addLabel="+ Add origin"
                columns={[
                  { key: "name", label: "Origin", placeholder: "e.g. Yirgacheffe" },
                  { key: "process", label: "Process", placeholder: "Washed, Natural" },
                  { key: "altitude", label: "Altitude", placeholder: "1,750–2,200 m" },
                  { key: "grades", label: "Grades", placeholder: "G1–G2" },
                  { key: "profile", label: "Cup profile", placeholder: "Jasmine, bergamot, lemon" },
                ]}
              />
            </section>

            <section className="a-card" id="tea">
              <div className="a-card__head">
                <h2>Tea grades</h2>
                <p>Tea section, Export and Import tabs</p>
              </div>
              <ListEditor
                kind="teaGrades"
                template="110px 1fr 1fr 1.4fr"
                initialRows={teaGrades.map(({ direction, grade, type, bestFor }) => ({ direction, grade, type, bestFor }))}
                newRow={{ direction: "export", grade: "", type: "", bestFor: "" }}
                addLabel="+ Add tea grade"
                columns={[
                  { key: "direction", label: "Direction", type: "select", options: dirOptions },
                  { key: "grade", label: "Grade or tea", placeholder: "e.g. BP1" },
                  { key: "type", label: "Type or grades", placeholder: "Broken Pekoe 1" },
                  { key: "bestFor", label: "Best for", placeholder: "Strong liquor, blends" },
                ]}
              />
            </section>

            <section className="a-card" id="faq">
              <div className="a-card__head">
                <h2>Buyer FAQ</h2>
                <p>Untick &ldquo;Show&rdquo; to hide a question without deleting it</p>
              </div>
              <ListEditor
                kind="faqs"
                template="1fr 1.6fr 70px"
                initialRows={faqs.map(({ question, answer, published }) => ({ question, answer, published }))}
                newRow={{ question: "", answer: "", published: true }}
                addLabel="+ Add question"
                columns={[
                  { key: "question", label: "Question", type: "textarea" },
                  { key: "answer", label: "Answer", type: "textarea" },
                  { key: "published", label: "Show", type: "checkbox" },
                ]}
              />
            </section>
          </div>
        )}
      </Loaded>
    </>
  );
}
