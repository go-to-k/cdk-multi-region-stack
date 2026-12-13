import { awscdk, Component } from 'projen';
import { GithubCredentials, PullRequestLintTrigger } from 'projen/lib/github';
import { JobStep } from 'projen/lib/github/workflows-model';
import { NodePackageManager, TrailingComma } from 'projen/lib/javascript';
const project = new awscdk.AwsCdkConstructLibrary({
  author: 'go-to-k',
  authorAddress: '24818752+go-to-k@users.noreply.github.com',
  // 2.254.0: `@aws-cdk/core:defaultCrossStackReferences` (strong/weak/both) introduced
  cdkVersion: '2.254.0',
  defaultReleaseBranch: 'main',
  projenCredentials: GithubCredentials.fromApp(),
  // ts-node cannot run the TS 7 (native) compiler, so pin the 5.x toolchain
  jsiiVersion: '~5.9.0',
  typescriptVersion: '~5.9.0',
  name: 'cdk-multi-region-stack',
  projenrcTs: true,
  repositoryUrl: 'https://github.com/go-to-k/cdk-multi-region-stack',
  description:
    'A CDK Stack that lets you place resources in other regions while keeping them in one logical stack',
  prettier: true,
  prettierOptions: {
    settings: {
      singleQuote: true,
      jsxSingleQuote: true,
      trailingComma: TrailingComma.ALL,
      semi: true,
      printWidth: 100,
    },
  },
  eslintOptions: {
    dirs: ['src'],
    prettier: true,
    ignorePatterns: ['example/**/*', 'test/*.snapshot/**/*', '*.d.ts'],
  },
  license: 'Apache-2.0',
  keywords: [
    'aws',
    'cdk',
    'aws-cdk',
    'multi-region',
    'cross-region',
    'stack',
    'cloudfront',
    'acm',
    'waf',
  ],
  gitignore: [
    '*.js',
    '*.d.ts',
    'cdk.out/',
    '.DS_Store',
    'test/cdk-integ.*.snapshot/**/*',
    '!test/integ.*.snapshot/**/*',
  ],
  // integ-runner is versioned independently since the CLI split; integ-tests-alpha follows aws-cdk-lib
  devDeps: ['@aws-cdk/integ-runner@^2.202.1', '@aws-cdk/integ-tests-alpha@2.254.0-alpha.0'],
  githubOptions: {
    pullRequestLintOptions: {
      // pull_request_target is restricted on public repos by default; the lint needs no write token
      trigger: PullRequestLintTrigger.PULL_REQUEST,
      semanticTitleOptions: {
        types: ['feat', 'fix', 'chore', 'docs', 'test', 'refactor', 'ci'],
      },
    },
  },
  packageManager: NodePackageManager.PNPM,
  workflowNodeVersion: '24',
  npmTrustedPublishing: true,
  releaseEnvironment: 'npm-publish',
  jsiiReleaseVersion: '0.3.16',
});
project.setScript('integ', 'integ-runner --language typescript');
project.setScript('integ:update', 'integ-runner --language typescript --update-on-failed');
// actions/checkout defaults to persist-credentials: true, which leaves the job token in
// .git/config for every later step (dependency install scripts included). Turn it off for
// every checkout that is not handed an explicit token: the only ones that are (self-mutation)
// push with the persisted credentials. projen has no option for this, so rewrite the jobs
// after every component (including the release workflow, rendered in preSynthesize) added them.
// The build job's steps are a lazy function rendered at synth, so wrap it rather than map it.
class CheckoutWithoutPersistedCredentials extends Component {
  public preSynthesize(): void {
    for (const workflow of project.github?.workflows ?? []) {
      for (const [id, job] of Object.entries(workflow.jobs)) {
        if (!('steps' in job)) continue;
        const steps: unknown = job.steps;
        if (typeof steps === 'function') {
          const lazy = () => withoutPersistedCredentials((steps as () => JobStep[])());
          workflow.updateJob(id, { ...job, steps: lazy as unknown as JobStep[] });
        } else if (Array.isArray(steps) && steps.some(isUnpersistable)) {
          workflow.updateJob(id, { ...job, steps: withoutPersistedCredentials(steps) });
        }
      }
    }
  }
}
function isUnpersistable(step: JobStep): boolean {
  return !!step.uses?.startsWith('actions/checkout@') && step.with?.token === undefined;
}
function withoutPersistedCredentials(steps: JobStep[]): JobStep[] {
  return steps.map((s) =>
    isUnpersistable(s) ? { ...s, with: { ...s.with, 'persist-credentials': false } } : s,
  );
}
new CheckoutWithoutPersistedCredentials(project);

project.synth();
