'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Layers } from 'lucide-react';

interface FiltersCardProps {
  radiusMiles: number;
  searchQuery: string;
  onRadiusChange: (value: number) => void;
  onSearchQueryChange: (value: string) => void;
  onSearch: () => void;
}

export function FiltersCard({
  radiusMiles,
  searchQuery,
  onRadiusChange,
  onSearchQueryChange,
  onSearch,
}: FiltersCardProps) {
  return (
    <Card className="w-72 shadow-lg bg-background/80">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Layers className="h-5 w-5" /> Filters
        </CardTitle>
        <CardDescription>Search location • Radius is visual only</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <div className="text-sm font-medium mb-2">Search Location</div>
          <div className="flex gap-2">
            <Input
              placeholder="Zip, city, state..."
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSearch()}
            />
            <Button size="sm" onClick={onSearch}>Go</Button>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-2">
            <span>Radius Filter</span>
            <span className="font-mono">{radiusMiles} miles</span>
          </div>
          <Slider
            value={[radiusMiles]}
            onValueChange={(value) => {
              const val = Array.isArray(value) ? value[0] : value;
              onRadiusChange(typeof val === 'number' ? val : 20);
            }}
            min={5}
            max={50}
            step={5}
            className="w-full"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Visual radius from search location
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
