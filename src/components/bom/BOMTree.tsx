import { Badge } from '../ui/badge';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../ui/table';

interface BOMItem {
  id: number;
  level: number;
  part_number: string;
  description?: string;
  qty: number;
  uom: string;
  vendor_raw?: string;
  supply_type?: string;
  path: string;
  is_substitute?: boolean;
}

interface BOMTreeProps {
  items: BOMItem[];
}

export function BOMTree({ items }: BOMTreeProps) {
  return (
    <Table className="min-w-full">
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">Level</TableHead>
          <TableHead>품번</TableHead>
          <TableHead>품명</TableHead>
          <TableHead>수량</TableHead>
          <TableHead>단위</TableHead>
          <TableHead>업체</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item, idx) => {
          // Substitute items have level -1, let's indent them under their parent
          const indentLevel = item.level < 0 ? (item.path.split('.').length - 1) : item.level;
          return (
            <TableRow key={`${item.id}-${idx}`}>
              <TableCell>
                <div style={{ paddingLeft: `${indentLevel * 1.5}rem` }}>
                  <Badge variant={item.level < 0 ? "secondary" : "default"}>
                    {item.level < 0 ? 'S' : item.level}
                  </Badge>
                </div>
              </TableCell>
              <TableCell className="font-medium">
                {item.part_number}
                {item.supply_type === 'S' && <Badge variant="destructive" className="ml-2 text-[10px]">대체</Badge>}
              </TableCell>
              <TableCell>{item.description}</TableCell>
              <TableCell>{item.qty}</TableCell>
              <TableCell>{item.uom}</TableCell>
              <TableCell>{item.vendor_raw}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
