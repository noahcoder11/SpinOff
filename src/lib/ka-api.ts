import { prisma } from "./prisma";
import { computeHotScore } from "./auth";

const KA_GRAPHQL_BASE = "https://www.khanacademy.org/api/internal/graphql";

export const KA_HOTLIST_QUERY = `query hotlist($curationNodeId: String, $onlyOfficialProjectSpinoffs: Boolean!, $sort: ListProgramSortOrder, $pageInfo: ListProgramsPageInfo, $userAuthoredContentTypes: [UserAuthoredContentType!]) {
  listTopPrograms(
    curationNodeId: $curationNodeId
    onlyOfficialProjectSpinoffs: $onlyOfficialProjectSpinoffs
    sort: $sort
    pageInfo: $pageInfo
    userAuthoredContentTypes: $userAuthoredContentTypes
  ) {
    complete
    cursor
    programs {
      id
      key
      author {
        kaid
        __typename
      }
      authorNickname
      displayableSpinoffCount
      imagePath
      sumVotesIncremented
      translatedTitle: title
      url
      __typename
    }
    __typename
  }
}`;

export const KA_PROGRAM_QUERY = `query programQuery($programId: String!) {
  programById(id: $programId) {
    byChild
    category
    created
    creatorProfile: author {
      id
      nickname
      profileRoot
      profile {
        accessLevel
        __typename
      }
      __typename
    }
    deleted
    description
    spinoffCount: displayableSpinoffCount
    docsUrlPath
    flags
    flaggedBy: flaggedByKaids
    flaggedByUser: isFlaggedByCurrentUser
    height
    hideFromHotlist
    id
    imagePath
    isProjectOrFork: originIsProject
    isOwner
    kaid: authorKaid
    key
    newUrlPath
    originScratchpad: originProgram {
      deleted
      translatedTitle
      url
      __typename
    }
    restrictPosting
    revision: latestRevision {
      id
      code
      configVersion
      created
      editorType
      folds
      __typename
    }
    slug
    sumVotesIncremented
    title
    topic: parentCurationNode {
      id
      nodeSlug: slug
      relativeUrl
      slug
      translatedTitle
      __typename
    }
    translatedTitle
    url
    userAuthoredContentType
    upVoted
    width
    __typename
  }
}`;

export interface KaHotlistProgram {
  id: string;
  key?: string;
  author?: { kaid?: string };
  authorNickname?: string;
  displayableSpinoffCount?: number;
  imagePath?: string;
  sumVotesIncremented?: number;
  translatedTitle?: string;
  url?: string;
}

export interface KaProgramDetail {
  id: string;
  title?: string;
  translatedTitle?: string;
  description?: string;
  created?: string;
  kaid?: string;
  width?: number;
  height?: number;
  imagePath?: string;
  sumVotesIncremented?: number;
  spinoffCount?: number;
  userAuthoredContentType?: string;
  creatorProfile?: {
    id?: string;
    kaid?: string;
    nickname?: string;
    profileRoot?: string;
  };
  originScratchpad?: {
    deleted?: boolean;
    translatedTitle?: string;
    url?: string;
  } | null;
  revision?: {
    code?: string;
    editorType?: string;
  } | null;
}

export async function fetchKaHotlistPage(options: {
  sort: "HOT" | "TOP" | "RECENT";
  cursor?: string | null;
  itemsPerPage?: number;
  curationNodeId?: string;
}): Promise<{
  programs: KaHotlistProgram[];
  cursor: string | null;
  complete: boolean;
}> {
  const res = await fetch(`${KA_GRAPHQL_BASE}/hotlist?lang=en`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; SpinOffArchiver/1.0)",
    },
    body: JSON.stringify({
      operationName: "hotlist",
      variables: {
        curationNodeId: options.curationNodeId || "xffde7c31",
        onlyOfficialProjectSpinoffs: false,
        sort: options.sort,
        pageInfo: {
          itemsPerPage: Math.min(40, Math.max(1, options.itemsPerPage ?? 20)),
          cursor: options.cursor || null,
        },
      },
      query: KA_HOTLIST_QUERY,
    }),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`KA hotlist failed (${res.status}): ${text.slice(0, 160)}`);
  }
  const json = JSON.parse(text);
  const list = json?.data?.listTopPrograms;
  if (!list) {
    throw new Error(`Unexpected KA hotlist payload: ${text.slice(0, 160)}`);
  }

  return {
    programs: Array.isArray(list.programs) ? list.programs : [],
    cursor: list.cursor || null,
    complete: Boolean(list.complete),
  };
}

export async function fetchKaProgramDetail(
  programId: string
): Promise<KaProgramDetail | null> {
  const res = await fetch(`${KA_GRAPHQL_BASE}/programQuery?lang=en`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; SpinOffArchiver/1.0)",
    },
    body: JSON.stringify({
      operationName: "programQuery",
      variables: { programId: String(programId) },
      query: KA_PROGRAM_QUERY,
    }),
  });

  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  return json?.data?.programById ?? null;
}

const AVATAR_PALETTE = [
  "#059669",
  "#0284c7",
  "#7c3aed",
  "#d97706",
  "#e11d48",
  "#0f766e",
  "#4f46e5",
  "#0891b2",
];

const AVATAR_EMOJIS = ["⚡", "🚀", "🎨", "🕹️", "🌌", "🧠", "🌿", "✨", "🔥", "🎯"];

function pickFrom<T>(arr: T[], seed: string): T {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return arr[Math.abs(hash) % arr.length];
}

function extractUsernameFromProfileRoot(
  profileRoot?: string | null,
  nickname?: string | null,
  kaid?: string | null
): { username: string; kaUsername: string | null } {
  let kaUsername: string | null = null;
  if (profileRoot) {
    const m = profileRoot.match(/^\/profile\/([^/]+)\/?$/i);
    if (m && m[1] && !m[1].startsWith("kaid_")) {
      kaUsername = m[1];
    }
  }
  const base = (kaUsername || nickname || "ka_coder")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 22);

  const suffix = kaid ? kaid.slice(-4) : "0000";
  const username = base.length >= 2 ? base : `ka_${suffix}`;
  return { username, kaUsername };
}

function mapEnvironment(kaType?: string | null, editorType?: string | null): string {
  const combined = `${kaType || ""} ${editorType || ""}`.toLowerCase();
  if (combined.includes("webpage") || combined.includes("html")) return "webpage";
  if (combined.includes("sql")) return "sql";
  return "pjs";
}

async function upsertKaUser(params: {
  kaid: string;
  nickname: string;
  profileRoot?: string | null;
}) {
  const existingByKaid = await prisma.user.findUnique({
    where: { kaid: params.kaid },
  });
  if (existingByKaid) {
    return { user: existingByKaid, created: false };
  }

  const { username: desiredUsername, kaUsername } =
    extractUsernameFromProfileRoot(params.profileRoot, params.nickname, params.kaid);

  let finalUsername = desiredUsername;
  const taken = await prisma.user.findUnique({
    where: { username: finalUsername },
  });
  if (taken) {
    finalUsername = `${desiredUsername.slice(0, 18)}_${params.kaid.slice(-5)}`;
  }

  const user = await prisma.user.create({
    data: {
      username: finalUsername,
      displayName: (params.nickname || finalUsername).slice(0, 48),
      bio: `Imported from Khan Academy Computer Programming${
        kaUsername ? ` (@${kaUsername})` : ""
      }.`,
      kaid: params.kaid,
      kaUsername: kaUsername || params.nickname || null,
      avatarColor: pickFrom(AVATAR_PALETTE, params.kaid),
      avatarEmoji: pickFrom(AVATAR_EMOJIS, params.kaid),
      isImported: true,
      isClaimed: false,
    },
  });

  return { user, created: true };
}

export const KA_USER_PROGRAMS_QUERY = `query projectsAuthoredByUser($kaid: String, $pageInfo: ListProgramsPageInfo, $sort: ListProgramSortOrder) {
  user(kaid: $kaid) {
    id
    programs(pageInfo: $pageInfo, sort: $sort) {
      complete
      cursor
      programs {
        id
        key
        authorKaid
        authorNickname
        displayableSpinoffCount
        imagePath
        sumVotesIncremented
        translatedTitle: title
        url
        __typename
      }
      __typename
    }
    __typename
  }
}`;

export async function fetchKaUserProgramsPage(options: {
  kaid: string;
  cursor?: string | null;
  itemsPerPage?: number;
  sort?: "TOP" | "RECENT" | "HOT";
}): Promise<{
  programs: KaHotlistProgram[];
  cursor: string | null;
  complete: boolean;
}> {
  const res = await fetch(`${KA_GRAPHQL_BASE}/projectsAuthoredByUser?lang=en`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; SpinOffArchiver/1.0)",
    },
    body: JSON.stringify({
      operationName: "projectsAuthoredByUser",
      variables: {
        kaid: options.kaid,
        pageInfo: {
          cursor: options.cursor || null,
          itemsPerPage: Math.min(40, Math.max(1, options.itemsPerPage ?? 25)),
        },
        sort: options.sort || "TOP",
      },
      query: KA_USER_PROGRAMS_QUERY,
    }),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(
      `KA projectsAuthoredByUser failed (${res.status}): ${text.slice(0, 160)}`
    );
  }
  const json = JSON.parse(text);
  const list = json?.data?.user?.programs;
  if (!list) {
    throw new Error(`No public programs found for ${options.kaid}`);
  }
  return {
    programs: Array.isArray(list.programs) ? list.programs : [],
    cursor: list.cursor || null,
    complete: Boolean(list.complete),
  };
}

export async function importAllKaProgramsByKaid(options: {
  kaid: string;
  cursor?: string | null;
  itemsPerPage?: number;
  linkToUsername?: string;
}) {
  const page = await fetchKaUserProgramsPage({
    kaid: options.kaid,
    cursor: options.cursor,
    itemsPerPage: options.itemsPerPage ?? 25,
    sort: "TOP",
  });

  // Optionally attach to an existing SpinOff user account (e.g. "noahcoder11")
  let overrideUserId: string | null = null;
  if (options.linkToUsername) {
    const existing = await prisma.user.findUnique({
      where: { username: options.linkToUsername.toLowerCase() },
    });
    if (existing) {
      overrideUserId = existing.id;
      if (!existing.kaid) {
        await prisma.user
          .update({
            where: { id: existing.id },
            data: { kaid: options.kaid },
          })
          .catch(() => {});
      }
    }
  }

  let imported = 0;
  let skipped = 0;
  const titles: string[] = [];

  for (let i = 0; i < page.programs.length; i += 6) {
    const chunk = page.programs.slice(i, i + 6);
    const details = await Promise.all(
      chunk.map((item) => fetchKaProgramDetail(item.id).catch(() => null))
    );

    for (let j = 0; j < chunk.length; j++) {
      const summary = chunk[j];
      const detail = details[j];
      const code = detail?.revision?.code;
      if (!code || code.trim().length === 0) {
        skipped++;
        continue;
      }

      try {
        let authorId = overrideUserId;
        if (!authorId) {
          const nickname =
            detail?.creatorProfile?.nickname ||
            summary.authorNickname ||
            "KA Creator";
          const { user } = await upsertKaUser({
            kaid: options.kaid,
            nickname,
            profileRoot: detail?.creatorProfile?.profileRoot,
          });
          authorId = user.id;
        }

        const env = mapEnvironment(
          detail?.userAuthoredContentType,
          detail?.revision?.editorType
        );
        const votes =
          detail?.sumVotesIncremented ?? summary.sumVotesIncremented ?? 0;
        const spinoffs =
          detail?.spinoffCount ?? summary.displayableSpinoffCount ?? 0;
        const createdAt = detail?.created ? new Date(detail.created) : new Date();
        const title = (
          detail?.translatedTitle ||
          detail?.title ||
          summary.translatedTitle ||
          "Untitled KA Program"
        ).slice(0, 120);

        const imageUrl = detail?.imagePath || summary.imagePath || null;
        const thumbnailData = imageUrl
          ? imageUrl.startsWith("http")
            ? imageUrl
            : `https://www.khanacademy.org${imageUrl}`
          : null;

        await prisma.program.upsert({
          where: { kaId: String(summary.id) },
          update: {
            title,
            description: (detail?.description || "").slice(0, 500),
            code,
            thumbnailData,
            authorId,
            importedVotes: votes,
            voteCount: votes,
            importedSpinoffs: spinoffs,
            spinoffCount: spinoffs,
            hotScore: computeHotScore(votes, spinoffs, createdAt),
          },
          create: {
            kaId: String(summary.id),
            title,
            description:
              (detail?.description || "").slice(0, 500) ||
              `Imported from Khan Academy (#${summary.id}).`,
            environment: env,
            code,
            width: detail?.width || (env === "pjs" ? 400 : 600),
            height: detail?.height || (env === "pjs" ? 400 : 450),
            thumbnailData,
            tags: `ka-import,${env}`,
            authorId,
            importedVotes: votes,
            voteCount: votes,
            importedSpinoffs: spinoffs,
            spinoffCount: spinoffs,
            hotScore: computeHotScore(votes, spinoffs, createdAt),
            createdAt,
          },
        });
        imported++;
        titles.push(title);
      } catch {
        skipped++;
      }
    }
  }

  return {
    fetched: page.programs.length,
    imported,
    skipped,
    titles,
    nextCursor: page.cursor,
    complete: page.complete,
  };
}

export async function importSingleKaProgramById(rawInput: string) {
  // Accept full KA URL or numeric scratchpad ID
  const match = rawInput.trim().match(/(\d{10,20})/);
  if (!match) {
    throw new Error(`Could not find a valid KA program ID in "${rawInput}"`);
  }
  const programId = match[1];
  const detail = await fetchKaProgramDetail(programId);
  if (!detail || !detail.revision?.code) {
    throw new Error(`Program #${programId} was not found or has no code on KA.`);
  }

  const kaid =
    detail.kaid ||
    detail.creatorProfile?.kaid ||
    detail.creatorProfile?.id ||
    `kaid_prog_${programId}`;
  const nickname = detail.creatorProfile?.nickname || "KA Creator";

  const { user } = await upsertKaUser({
    kaid,
    nickname,
    profileRoot: detail.creatorProfile?.profileRoot,
  });

  const env = mapEnvironment(
    detail.userAuthoredContentType,
    detail.revision?.editorType
  );
  const votes = detail.sumVotesIncremented ?? 0;
  const spinoffs = detail.spinoffCount ?? 0;
  const createdAt = detail.created ? new Date(detail.created) : new Date();
  const title = (
    detail.translatedTitle ||
    detail.title ||
    "Untitled KA Program"
  ).slice(0, 120);

  const imageUrl = detail.imagePath || null;
  const thumbnailData = imageUrl
    ? imageUrl.startsWith("http")
      ? imageUrl
      : `https://www.khanacademy.org${imageUrl}`
    : null;

  const program = await prisma.program.upsert({
    where: { kaId: programId },
    update: {
      title,
      description: (detail.description || "").slice(0, 500),
      code: detail.revision.code,
      thumbnailData,
      importedVotes: votes,
      voteCount: votes,
      importedSpinoffs: spinoffs,
      spinoffCount: spinoffs,
      hotScore: computeHotScore(votes, spinoffs, createdAt),
    },
    create: {
      kaId: programId,
      title,
      description:
        (detail.description || "").slice(0, 500) ||
        `Imported directly from Khan Academy (#${programId}).`,
      environment: env,
      code: detail.revision.code,
      width: detail.width || (env === "pjs" ? 400 : 600),
      height: detail.height || (env === "pjs" ? 400 : 450),
      thumbnailData,
      tags: `ka-import,${env}`,
      authorId: user.id,
      importedVotes: votes,
      voteCount: votes,
      importedSpinoffs: spinoffs,
      spinoffCount: spinoffs,
      hotScore: computeHotScore(votes, spinoffs, createdAt),
      createdAt,
    },
    include: {
      author: { select: { username: true, displayName: true } },
    },
  });

  return program;
}

export async function importKaHotlistBatch(options: {
  sort: "HOT" | "TOP" | "RECENT";
  cursor?: string | null;
  itemsPerPage?: number;
  concurrency?: number;
}) {
  const page = await fetchKaHotlistPage({
    sort: options.sort,
    cursor: options.cursor,
    itemsPerPage: options.itemsPerPage ?? 20,
  });

  const concurrency = options.concurrency ?? 6;
  let usersCreated = 0;
  let programsUpserted = 0;
  let skipped = 0;

  // Process in small concurrent chunks to be respectful to KA servers and fast
  for (let i = 0; i < page.programs.length; i += concurrency) {
    const chunk = page.programs.slice(i, i + concurrency);
    const details = await Promise.all(
      chunk.map((item) => fetchKaProgramDetail(item.id).catch(() => null))
    );

    for (let j = 0; j < chunk.length; j++) {
      const summary = chunk[j];
      const detail = details[j];
      const code = detail?.revision?.code;
      if (!code || code.trim().length === 0) {
        skipped++;
        continue;
      }

      const kaid =
        detail?.kaid ||
        detail?.creatorProfile?.kaid ||
        detail?.creatorProfile?.id ||
        summary.author?.kaid ||
        `kaid_prog_${summary.id}`;

      const nickname =
        detail?.creatorProfile?.nickname ||
        summary.authorNickname ||
        "KA Creator";

      try {
        const { user, created } = await upsertKaUser({
          kaid,
          nickname,
          profileRoot: detail?.creatorProfile?.profileRoot,
        });
        if (created) usersCreated++;

        const env = mapEnvironment(
          detail?.userAuthoredContentType,
          detail?.revision?.editorType
        );
        const votes =
          detail?.sumVotesIncremented ?? summary.sumVotesIncremented ?? 0;
        const spinoffs =
          detail?.spinoffCount ?? summary.displayableSpinoffCount ?? 0;
        const createdAt = detail?.created ? new Date(detail.created) : new Date();
        const title = (
          detail?.translatedTitle ||
          detail?.title ||
          summary.translatedTitle ||
          "Untitled KA Program"
        ).slice(0, 120);

        const imageUrl = detail?.imagePath || summary.imagePath || null;
        const thumbnailData = imageUrl
          ? imageUrl.startsWith("http")
            ? imageUrl
            : `https://www.khanacademy.org${imageUrl}`
          : null;

        await prisma.program.upsert({
          where: { kaId: String(summary.id) },
          update: {
            title,
            description: (detail?.description || "").slice(0, 500),
            code,
            thumbnailData,
            importedVotes: votes,
            voteCount: votes,
            importedSpinoffs: spinoffs,
            spinoffCount: spinoffs,
            hotScore: computeHotScore(votes, spinoffs, createdAt),
          },
          create: {
            kaId: String(summary.id),
            title,
            description:
              (detail?.description || "").slice(0, 500) ||
              `Imported from Khan Academy (${options.sort} list).`,
            environment: env,
            code,
            width: detail?.width || (env === "pjs" ? 400 : 600),
            height: detail?.height || (env === "pjs" ? 400 : 450),
            thumbnailData,
            tags: `ka-import,${env},${options.sort.toLowerCase()}`,
            authorId: user.id,
            importedVotes: votes,
            voteCount: votes,
            importedSpinoffs: spinoffs,
            spinoffCount: spinoffs,
            hotScore: computeHotScore(votes, spinoffs, createdAt),
            createdAt,
          },
        });
        programsUpserted++;
      } catch {
        skipped++;
      }
    }
  }

  return {
    fetched: page.programs.length,
    usersCreated,
    programsUpserted,
    skipped,
    nextCursor: page.cursor,
    complete: page.complete,
  };
}
