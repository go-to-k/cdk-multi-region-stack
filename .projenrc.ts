import { awscdk } from 'projen';
import { GithubCredentials, PullRequestLintTrigger } from 'projen/lib/github';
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
project.synth();
