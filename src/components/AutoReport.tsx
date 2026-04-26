import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { ScrollArea } from '../../components/ui/scroll-area';
import { FileText, ClipboardList, Package, Hash, Download } from 'lucide-react';
import { Button } from '../../components/ui/button';

export const AutoReport: React.FC = () => {
  return (
    <div className="flex flex-col h-full bg-black p-6 gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-100">AutoReport Service</h1>
          <p className="text-sm text-neutral-500">Automated logistics reports and planning tools</p>
        </div>
        <Button variant="outline" className="gap-2 border-neutral-800 bg-neutral-900 text-neutral-300">
          <Download className="w-4 h-4" />
          Export All Reports
        </Button>
      </div>

      <Tabs defaultValue="bom" className="flex-1 flex flex-col">
        <TabsList className="bg-neutral-900 border-neutral-800 p-1 self-start">
          <TabsTrigger value="bom" className="gap-2 data-[state=active]:bg-blue-600">
            <FileText className="w-4 h-4" />
            BOM
          </TabsTrigger>
          <TabsTrigger value="daily" className="gap-2 data-[state=active]:bg-blue-600">
            <ClipboardList className="w-4 h-4" />
            Daily Plan
          </TabsTrigger>
          <TabsTrigger value="parts" className="gap-2 data-[state=active]:bg-blue-600">
            <Package className="w-4 h-4" />
            Part List
          </TabsTrigger>
          <TabsTrigger value="counter" className="gap-2 data-[state=active]:bg-blue-600">
            <Hash className="w-4 h-4" />
            Item Counter
          </TabsTrigger>
        </TabsList>

        <div className="mt-6 flex-1 overflow-hidden">
          <TabsContent value="bom" className="h-full m-0">
            <Card className="h-full bg-neutral-900 border-neutral-800 flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg">Bill of Materials (BOM)</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-hidden">
                <ScrollArea className="h-full">
                  <Table>
                    <TableHeader className="bg-neutral-950">
                      <TableRow className="border-neutral-800">
                        <TableHead className="text-neutral-400">Part ID</TableHead>
                        <TableHead className="text-neutral-400">Description</TableHead>
                        <TableHead className="text-neutral-400">Quantity</TableHead>
                        <TableHead className="text-neutral-400">Unit Cost</TableHead>
                        <TableHead className="text-neutral-400">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <TableRow key={i} className="border-neutral-800 hover:bg-neutral-800/50">
                          <TableCell className="font-mono text-blue-400">P-{1000 + i}</TableCell>
                          <TableCell className="text-neutral-300">Chassis Component Type {String.fromCharCode(64 + i)}</TableCell>
                          <TableCell className="text-neutral-300">{i * 10}</TableCell>
                          <TableCell className="text-neutral-300">${(i * 2.5).toFixed(2)}</TableCell>
                          <TableCell className="text-neutral-100 font-bold">${(i * 10 * i * 2.5).toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="daily" className="h-full m-0">
            <Card className="h-full bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle className="text-lg">Daily Production Plan</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-neutral-950 rounded-lg border border-neutral-800">
                    <p className="text-xs text-neutral-500 uppercase font-bold mb-1">Target Output</p>
                    <p className="text-2xl font-bold text-blue-500">1,200 Units</p>
                  </div>
                  <div className="p-4 bg-neutral-950 rounded-lg border border-neutral-800">
                    <p className="text-xs text-neutral-500 uppercase font-bold mb-1">Current Progress</p>
                    <p className="text-2xl font-bold text-green-500">745 Units</p>
                  </div>
                  <div className="p-4 bg-neutral-950 rounded-lg border border-neutral-800">
                    <p className="text-xs text-neutral-500 uppercase font-bold mb-1">Estimated Completion</p>
                    <p className="text-2xl font-bold text-neutral-300">18:45 PM</p>
                  </div>
                </div>
                <div className="mt-8">
                  <h3 className="text-sm font-bold mb-4 text-neutral-400">Shift Schedule</h3>
                  <div className="space-y-3">
                    {['Morning Shift', 'Afternoon Shift', 'Night Shift'].map((shift, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-neutral-800/30 rounded-lg border border-neutral-800">
                        <span className="text-sm text-neutral-200">{shift}</span>
                        <span className="text-xs text-neutral-500">08:00 - 16:00</span>
                        <span className="text-xs font-bold text-blue-400">ACTIVE</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="parts" className="h-full m-0">
             <Card className="h-full bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle className="text-lg">Part Inventory List</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-hidden">
                <ScrollArea className="h-full">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
                      <div key={i} className="p-4 bg-neutral-950 rounded-lg border border-neutral-800 flex flex-col gap-2">
                        <div className="flex justify-between items-start">
                          <span className="text-[10px] font-mono text-neutral-500">SKU-{5000 + i}</span>
                          <span className={`w-2 h-2 rounded-full ${i % 3 === 0 ? 'bg-red-500' : 'bg-green-500'}`} />
                        </div>
                        <p className="text-sm font-bold text-neutral-200">Industrial Sensor v{i}</p>
                        <div className="flex justify-between items-end mt-2">
                          <span className="text-xs text-neutral-500">Stock</span>
                          <span className="text-lg font-mono text-blue-400">{i * 15}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="counter" className="h-full m-0">
            <Card className="h-full bg-neutral-900 border-neutral-800">
              <CardHeader>
                <CardTitle className="text-lg">Real-time Item Counter</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-8">
                  <div className="flex items-center justify-center p-12 bg-neutral-950 rounded-2xl border border-neutral-800 border-dashed">
                    <div className="text-center">
                      <p className="text-xs text-neutral-500 uppercase font-bold tracking-widest mb-2">Total Items Processed Today</p>
                      <p className="text-8xl font-bold text-blue-500 font-mono tabular-nums">14,285</p>
                      <p className="text-sm text-neutral-400 mt-4">+12.5% from yesterday</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <p className="text-xs text-neutral-500 uppercase font-bold">Passed QC</p>
                      <div className="flex items-end gap-2">
                        <span className="text-3xl font-bold text-green-500">13,902</span>
                        <span className="text-xs text-neutral-600 mb-1">97.3%</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs text-neutral-500 uppercase font-bold">Rejected</p>
                      <div className="flex items-end gap-2">
                        <span className="text-3xl font-bold text-red-500">383</span>
                        <span className="text-xs text-neutral-600 mb-1">2.7%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};
