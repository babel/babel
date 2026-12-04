import type { getOctokit, context as _context } from "@actions/github";
import { createOrUpdateComment } from "./_comment.ts";

const COMMENT_PREFIX =
  "Build successful! You can test your changes in the REPL here: ";

/**
 * Updates the REPL comment on a pull request with the latest build link.
 * It runs on the `workflow_run` event of the CI workflow: it finds the pull
 * request that the CI run was triggered by, retrieves its CircleCI job ID,
 * constructs the REPL URL, and either updates an existing comment or creates a
 * new one.
 */
export default async function (
  github: ReturnType<typeof getOctokit>,
  context: typeof _context
) {
  const { owner, repo } = context.repo;
  const run = context.payload.workflow_run;
  const headOwner: string = run.head_repository.owner.login;
  const headBranch: string = run.head_branch;
  const headSha: string = run.head_sha;
  const isFork = run.head_repository.full_name !== `${owner}/${repo}`;

  // `run.pull_requests` is always empty for PRs from forks, so look the PR up
  // by its head branch. If the PR has been updated in the meantime, the CI run
  // for the new commit will trigger this workflow again.
  const prs = await github.paginate(github.rest.pulls.list, {
    owner,
    repo,
    state: "open",
    head: `${headOwner}:${headBranch}`,
  });
  const pr = prs.find(pr => pr.head.sha === headSha);
  if (!pr) {
    console.log(
      `Skipping: no open PR from ${headOwner}:${headBranch} has head ${headSha}.`
    );
    return;
  }
  const pull_number = pr.number;

  const circleciId = await getCircleciJobId(
    isFork ? "pull/" + pull_number : headBranch,
    headSha,
    run.created_at
  );

  await createOrUpdateComment(github, {
    owner,
    repo,
    issue_number: pull_number,
    marker: COMMENT_PREFIX,
    body: `${COMMENT_PREFIX}https://babeljs.io/repl/build/${circleciId}`,
  });
}

// The CircleCI project ID of gh/babel/babel.
const CIRCLECI_PROJECT_ID = "7991cb64-4dbf-4c40-af52-297a7cfca5ac";

type Run = {
  id: string;
  attributes: { created_at: string };
  references: {
    event?: { attributes: { vcs?: { branch: string; revision: string } } };
  };
};

type Workflow = {
  id: string;
  attributes: {
    name: string;
    created_at: string;
    phase: string;
    outcome?: string | null;
  };
};

type Job = {
  id: string;
  attributes: {
    name: string;
    type: string;
    phase: string;
    outcome?: string | null;
    number: number;
  };
};

export async function getCircleciJobId(
  branch: string,
  headSha: string,
  createdAt: string
) {
  // CircleCI creates its run for the same push as the GitHub CI run created at
  // `createdAt`; allow an hour of delay.
  const since = Date.parse(createdAt) - 60 * 60 * 1000;
  // Stop starting new requests after ten minutes.
  const deadline = Date.now() + 10 * 60 * 1000;
  while (true) {
    let run: Run | undefined;
    const runsUrl = new URL(
      "https://circleci.com/api/v3/runs?" +
        new URLSearchParams({
          "filter[project_id]": CIRCLECI_PROJECT_ID,
          "page[limit]": "20",
        }).toString()
    );
    // Runs are returned newest-first and cannot be filtered by branch.
    pages: while (true) {
      const body = await request(runsUrl, deadline);
      for (const item of body.data as Run[]) {
        if (Date.parse(item.attributes.created_at) < since) break pages;
        const vcs = item.references.event?.attributes.vcs;
        // The revision is truncated to 12 characters.
        if (
          vcs?.branch === branch &&
          vcs.revision &&
          headSha.startsWith(vcs.revision)
        ) {
          run = item;
          break pages;
        }
      }
      if (!body.page?.next) break;
      runsUrl.searchParams.set("page[cursor]", body.page.next);
    }

    if (run) {
      const workflows: Workflow[] = [];
      const workflowsUrl = new URL(
        "https://circleci.com/api/v3/workflows?" +
          new URLSearchParams({
            "filter[run_id]": run.id,
            order_by: "created desc",
            "page[limit]": "20",
          }).toString()
      );
      while (true) {
        const body = await request(workflowsUrl, deadline);
        workflows.push(...body.data);
        if (!body.page?.next) break;
        workflowsUrl.searchParams.set("page[cursor]", body.page.next);
      }
      const workflow = latest(
        workflows.filter(item => item.attributes.name === "build-standalone"),
        item => item.attributes.created_at
      );

      if (workflow) {
        checkCompletion(workflow.attributes, `workflow ${workflow.id}`);
        const body = await request(
          new URL(
            "https://circleci.com/api/v3/jobs?" +
              new URLSearchParams({
                "filter[workflow_id]": workflow.id,
              }).toString()
          ),
          deadline
        );
        const jobs: Job[] = body.data;
        const matches = jobs.filter(
          item =>
            item.attributes.name === "build-standalone" &&
            item.attributes.type === "build"
        );
        if (matches.length > 1) {
          throw new Error(
            `Ambiguous CircleCI build-standalone jobs in workflow ${workflow.id}`
          );
        }
        const job = matches[0];
        if (job && checkCompletion(job.attributes, `job ${job.id}`)) {
          return job.attributes.number;
        }
      }
    }
    // Re-select both the run and the workflow so a rerun supersedes an old job.
    await wait(10000);
  }
}

function checkCompletion(
  { phase, outcome }: Workflow["attributes"] | Job["attributes"],
  name: string
) {
  if (phase !== "ended") return false;
  if (outcome !== "succeeded") {
    throw new Error(`CircleCI ${name} ended: ${outcome}`);
  }
  return true;
}

function latest<T>(items: T[], createdAt: (item: T) => string): T | undefined {
  items.sort((a, b) => Date.parse(createdAt(b)) - Date.parse(createdAt(a)));
  return items[0];
}

function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function request(url: URL, deadline: number): Promise<any> {
  if (Date.now() >= deadline) {
    throw new Error("Timed out waiting for CircleCI build-standalone");
  }
  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });
  return response.json();
}
