"use client";

import { useEffect, useRef, useState } from "react";
import { ProductSessionActionFeedback, useProductLogout } from "@vxturestudio/app-framework/shell/react";
import { subscribeUrl } from "../../entitlement/deeplink";
import { avatarInitial, contactLineFor, displayNameFor } from "../../auth/lib/display";
import { customerNavigation, productRoutes } from "../../framework/product-experience";
import { useProductSessionSnapshot } from "../../session-control";
import { callSign, formatScoreMs, type TrendPoint } from "../../game/rules";
import { TrendChart } from "./trend-chart";

// Each open rail fetches its data and refreshes after a completed run.

interface RunJson {
  scoreMs: number | null;
  outcome: "survived" | "hit" | null;
  playedAt: string;
}

interface RecordsData {
  allowed: boolean;
  window?: { kind: "last10"; limit: number } | { kind: "season" };
  season?: { key: string; label: string; startsAt: string; endsAt: string };
  top?: RunJson[];
  recent?: RunJson[];
  trend?: TrendPoint[] | null;
  trendAllowed?: boolean;
}

interface BoardEntry {
  rank: number;
  callSign: string;
  scoreMs: number;
  qualified: boolean;
  achievedAt: string;
  you: boolean;
}

interface BoardData {
  allowed: boolean;
  season?: { key: string; label: string; endsAt: string };
  seasonEntries?: BoardEntry[];
  allTimeEntries?: BoardEntry[];
  me?: { callSign: string; bestMs: number | null };
}

const RANKS = ["1st", "2nd", "3rd"];

/** Module shell: glowing-dot header bar with a fold toggle, deck-styled. */
export function DeckModule({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="deck-mod">
      <button className="deck-mod__head" onClick={onToggle} aria-expanded={open}>
        <i className="deck-mod__dot" aria-hidden />
        <span className="deck-mod__title">{title}</span>
        <span className="deck-mod__toggle" aria-hidden>
          {open ? "-" : "+"}
        </span>
      </button>
      {open && <div className="deck-mod__body">{children}</div>}
    </section>
  );
}

/** Inline upgrade action for a locked rail. */
function LockNote({ note, cta }: { note: string; cta: string }) {
  return (
    <div className="deck-lock">
      <p className="deck-lock__note">{note}</p>
      <a className="deck-btn deck-btn-quiet" href={subscribeUrl()}>
        {cta}
      </a>
    </div>
  );
}

function playedAtLabel(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

/** Fetch-on-open with an epoch: a finished run bumps it and an OPEN module
 * refetches; a closed one just forgets its cache and refetches on next open. */
function useModuleData<T>(url: string, open: boolean, epoch: number): T | null {
  const [data, setData] = useState<T | null>(null);
  const fetchedEpoch = useRef(-1);
  useEffect(() => {
    if (!open || fetchedEpoch.current === epoch) return;
    fetchedEpoch.current = epoch;
    fetch(url, { cache: "no-store" })
      .then(async (r) => (r.ok || r.status === 200 ? ((await r.json()) as T) : null))
      .then((d) => d && setData(d))
      .catch(() => undefined);
  }, [url, open, epoch]);
  return data;
}

export function RecordsModule({ open, onToggle, epoch }: { open: boolean; onToggle: () => void; epoch: number }) {
  const data = useModuleData<RecordsData>("/api/game/records", open, epoch);

  return (
    <DeckModule title="Your record" open={open} onToggle={onToggle}>
      {!data && <div className="deck-mod__loading">SYNCING...</div>}

      {data && !data.allowed && (
        <LockNote
          note="The free tier lets you play every day but keeps nothing. Starter records your last 10 runs, with your best three pinned above them."
          cta="UPGRADE TO STARTER"
        />
      )}

      {data?.allowed && (
        <>
          {/* The podium uses the current season. */}
          <div className="deck-mod__sub">{data.season?.label ?? "this season"} podium</div>
          <div className="deck-rows">
            {[0, 1, 2].map((i) => {
              const run = data.top?.[i];
              return (
                <div key={i} className="deck-row">
                  <span className="deck-row__rank">{RANKS[i]}</span>
                  {run ? (
                    <>
                      <span className="deck-row__value">{formatScoreMs(run.scoreMs ?? 0)}s</span>
                      <span className="deck-row__meta">{playedAtLabel(run.playedAt)}</span>
                    </>
                  ) : (
                    <span className="deck-row__meta">unclaimed</span>
                  )}
                </div>
              );
            })}
          </div>

          {data.trendAllowed ? (
            <div className="deck-trend">
              <div className="deck-mod__sub">Daily best - {data.season?.label ?? "this season"}</div>
              <TrendChart
                points={data.trend ?? []}
                startsAt={data.season?.startsAt ?? new Date().toISOString()}
                label={data.season?.label}
              />
            </div>
          ) : (
            <LockNote
              note="Pro widens the window from your last 10 runs to the whole season, draws your daily-best curve, and opens the global board."
              cta="UPGRADE TO PRO"
            />
          )}

          <div className="deck-mod__sub">
            Recent - {data.season?.label ?? "this season"}
            {data.window?.kind === "last10" ? " (last 10)" : ""}
          </div>
          {/* No display cap: the API already bounds the list (last-10 for
            * starter, RECENT_MAX for pro). This is the module's ONE scroll
            * region - podium, trend and the labels above stay pinned while
            * the recent rows move (owner review 2026-09-01). */}
          <div className="deck-rows deck-scroll">
            {(data.recent ?? []).map((r, i) => (
              <div key={i} className="deck-row">
                <span className={r.outcome === "survived" ? "deck-row__value deck-row__value--win" : "deck-row__value"}>
                  {formatScoreMs(r.scoreMs ?? 0)}s
                </span>
                <span className="deck-row__meta">{playedAtLabel(r.playedAt)}</span>
              </div>
            ))}
            {data.recent?.length === 0 && <div className="deck-row__meta">no finished runs yet</div>}
          </div>
        </>
      )}
    </DeckModule>
  );
}

export function BoardModule({ open, onToggle, epoch }: { open: boolean; onToggle: () => void; epoch: number }) {
  const data = useModuleData<BoardData>('/api/game/leaderboard', open, epoch);
  const [tab, setTab] = useState<'season' | 'alltime'>('season');

  const rows = (tab === 'season' ? data?.seasonEntries : data?.allTimeEntries) ?? [];
  // The pinned footer answers "where am I on THIS board": the row when
  // ranked, "outside top 100" when the board is full without you.
  const myRow = rows.find((e) => e.you);

  return (
    <DeckModule title='Global board' open={open} onToggle={onToggle}>
      {!data && <div className='deck-mod__loading'>SYNCING...</div>}

      {data && !data.allowed && (
        <LockNote
          note="Pro puts your best run up against everyone else's. Players appear as call signs - the board is global, identities are not."
          cta='UPGRADE TO PRO'
        />
      )}

      {data?.allowed && (
        <>
          <div className='deck-tabs' role='tablist'>
            <button
              className={tab === 'season' ? 'deck-tab deck-tab--active' : 'deck-tab'}
              role='tab'
              aria-selected={tab === 'season'}
              onClick={() => setTab('season')}
            >
              {data.season ? data.season.label.toUpperCase() : 'SEASON'}
            </button>
            <button
              className={tab === 'alltime' ? 'deck-tab deck-tab--active' : 'deck-tab'}
              role='tab'
              aria-selected={tab === 'alltime'}
              onClick={() => setTab('alltime')}
            >
              ALL-TIME
            </button>
          </div>
          <div className='deck-mod__sub'>
            {tab === 'season' && data.season
              ? `season ends ${new Date(data.season.endsAt).toLocaleDateString()} / top 100`
              : 'since day one / top 100'}
          </div>

          {/* The ONE scroll region: tabs and the season line stay pinned
              above, the you-are footer below; only the ranks move. */}
          <div className='deck-rows deck-scroll'>
            {rows.map((e) => (
              <div key={e.rank} className={e.you ? 'deck-row deck-row-you' : 'deck-row'}>
                <span className={e.rank <= 3 ? 'deck-row__rank' : 'deck-row__rank deck-row__rank--plain'}>
                  {e.rank}
                </span>
                <span className='deck-row__sign'>{e.callSign}</span>
                <span className={e.qualified ? 'deck-row__value deck-row__value--win' : 'deck-row__value'}>
                  {formatScoreMs(e.scoreMs)}s
                </span>
              </div>
            ))}
            {rows.length === 0 && (
              <div className='deck-row__meta'>
                {tab === 'season'
                  ? 'no finished runs this season yet - the board is one run away'
                  : 'nobody has finished a run yet'}
              </div>
            )}
          </div>
          {data.me && (
            <div className='deck-mod__foot deck-mod__sub'>
              you are <span className='deck-row__sign'>{data.me.callSign}</span>
              {myRow
                ? ` - #${myRow.rank} - ${formatScoreMs(myRow.scoreMs)}s`
                : data.me.bestMs != null
                  ? ` - outside top 100`
                  : ' - no finished runs yet'}
            </div>
          )}
        </>
      )}
    </DeckModule>
  );
}

// --- identity corner: avatar with the utility menu -------------------------

/** Debug/reference surfaces stay routable but live behind the avatar - the
 * app is one screen, and these are the template's service hatches, not
 * player destinations. */
const SERVICE_LINKS = [
  { href: "/chat", label: "CHAT" },
  { href: "/entitlement-matrix", label: "ENTITLEMENT MATRIX" },
];

/** Avatar + name in a quiet frame slot (owner review: the identity strip is
 * chrome, not content - it must not compete with the arena). Clicking opens
 * the service menu. */
export function AvatarBadge({ destination }: { destination: string }) {
  const logout = useProductLogout("customer");
  const state = useProductSessionSnapshot();
  const [openMenu, setOpenMenu] = useState(false);

  const authed = state?.authenticated === true;
  // Use the account display name or anonymous call sign.
  const user = state?.user;
  const name = displayNameFor(user, user?.sub ? callSign(user.sub) : "PILOT");
  const picture = user?.picture ?? null;
  const initial = avatarInitial(name);
  const who = contactLineFor(user) || name;

  return (
    <div className="deck-avatar-wrap">
      <button
        className="deck-id__ava"
        onClick={() => setOpenMenu((v) => !v)}
        aria-expanded={openMenu}
        aria-label="Account and service menu"
        title={who || undefined}
      >
        {picture ? (
          <img className="deck-id__img" src={picture} alt="" aria-hidden />
        ) : (
          <span className="deck-id__circle" aria-hidden>
            {initial}
          </span>
        )}
        <span className="deck-id__name">{name.toUpperCase()}</span>
      </button>
      {openMenu && (
        <div className="deck-menu">
          {who && <div className="deck-menu__who">{who}</div>}
          <a className="deck-menu__item" href={productRoutes.home}>WORKSPACE HOME</a>
          <div className="deck-menu__group">DEBUG TOOLS</div>
          {SERVICE_LINKS.map((l) => (
            <a key={l.href} className="deck-menu__item" href={l.href}>
              {l.label}
            </a>
          ))}
          {authed ? (
            <>
              <button type="button" className="deck-menu__item deck-menu__item--danger"
                onClick={logout.signOut} disabled={logout.status === "pending"}>
                SIGN OUT
              </button>
              {logout.status !== "idle" && <ProductSessionActionFeedback action="logout" locale="en-US" pending={logout.status === "pending"} />}
            </>
          ) : (
            <a className="deck-menu__item" href={customerNavigation.signInHref(destination)}>
              SIGN IN
            </a>
          )}
        </div>
      )}
    </div>
  );
}
