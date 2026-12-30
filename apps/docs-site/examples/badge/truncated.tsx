'use client';

import { IconGlyph } from '@ship-it-ui/icons';
import { Badge } from '@ship-it-ui/ui';

const label = 'Waiting for approval from the payments team';

/** The box limits the width; in the table cell, the badge's own `max-w-*` class does. */
export default function Example() {
  return (
    <div className="flex w-full max-w-[14rem] flex-col items-start gap-3">
      <Badge truncate variant="warn" dot>
        {label}
      </Badge>
      <Badge truncate color="#7c3aed" icon={<IconGlyph name="refresh" size={12} />}>
        {label}
      </Badge>
      <table className="text-body-sm">
        <tbody>
          <tr>
            <th scope="row" className="pe-3 text-start font-medium">
              Status
            </th>
            <td>
              <Badge truncate className="max-w-[9rem]">
                {label}
              </Badge>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
