import { Board, Panel, Title } from "@/components/kit";
import { currentUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { leaderboard } from "@/lib/domain";

export default async function Leaderboard() {
  const user = await currentUser();
  return (
    <>
      <Title title="Global Leaderboard" sub="Verified students, ranked by challenge marks only." />
      <Panel title="Rankings"><Board rows={leaderboard(readDb())} highlight={user?.id} /></Panel>
    </>
  );
}
