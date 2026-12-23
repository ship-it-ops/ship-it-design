import { CodeBlock } from '@ship-it-ui/ui';

const log = [
  '12:04:01 info  Resolving packages for the workspace and its seven applications',
  '12:04:02 info  Fetched 1,204 packages from the registry in 1.8s, 96 of them from the local cache',
  '12:04:05 warn  A peer dependency asks for a version range that the installed version does not satisfy; the install continues',
  '12:04:07 info  Linked the workspace packages into each application that depends on them',
  '12:04:09 info  Built the token stylesheet, the icon set and the component library',
  '12:04:14 info  Type-checked 412 files with no errors',
  '12:04:20 info  Ran 2,318 tests in 96 files: all passed',
  '12:04:21 info  Wrote the report to reports/build.html',
].join('\n');

export default function Example() {
  return (
    <CodeBlock
      className="w-full"
      title="build.log"
      language="log"
      code={log}
      wrap
      maxHeight={160}
      copyLabel="Copy the build log"
    />
  );
}
