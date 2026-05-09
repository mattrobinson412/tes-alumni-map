'use client';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { HelpCircle, MapPin, Search, Moon, Mail } from 'lucide-react';

interface HelpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HelpDialog({ open, onOpenChange }: HelpDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <HelpCircle className="h-5 w-5" /> How to use the TES Church Map
          </DialogTitle>
          <DialogDescription>
            Quick guide to navigating the map and finding churches, alumni, and ministry needs.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2 text-sm">
          <div>
            <div className="font-semibold flex items-center gap-2 mb-1">
              <MapPin className="h-4 w-4" /> Interacting with the Map
            </div>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li>Click or tap any marker (campus, alumni, or needs) to open a bottom drawer with details.</li>
              <li>Drag to pan and use the scroll wheel (or pinch on mobile) to zoom.</li>
              <li>The top bar shows your current radius — drag the slider to adjust the visual highlight.</li>
            </ul>
          </div>

          <div>
            <div className="font-semibold flex items-center gap-2 mb-1">
              <Search className="h-4 w-4" /> Search &amp; Filters
            </div>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li>Use the search bar at the top to jump to a city, zip, or state.</li>
              <li>Adjust the radius slider (5–50 miles) to change the highlight distance around the center.</li>
              <li>Tap the “Ministry Needs” button in the top bar to open a scrollable list of needs.</li>
              <li>Click any need in the list to open its details drawer.</li>
            </ul>
          </div>

          <div>
            <div className="font-semibold flex items-center gap-2 mb-1">
              <MapPin className="h-4 w-4" /> Nearest Churches
            </div>
            <p className="text-muted-foreground">
              Every details drawer shows the nearest campus and alumni within 120 miles (or “None within 120 mi” if nothing is close enough).
            </p>
          </div>

          <div>
            <div className="font-semibold flex items-center gap-2 mb-1">
              <Moon className="h-4 w-4" /> Dark Mode
            </div>
            <p className="text-muted-foreground">
              The site automatically follows your system preference. You can force dark or light mode using your OS settings or browser extensions.
            </p>
          </div>

          <div>
            <div className="font-semibold flex items-center gap-2 mb-1">
              <Mail className="h-4 w-4" /> Questions or Updates?
            </div>
            <div className="text-muted-foreground space-y-1">
              <div>
                <span className="font-medium">Website / technical issues:</span>{' '}
                <a href="mailto:mattrobinson412@gmail.com" className="underline hover:text-primary">mattrobinson412@gmail.com</a>
              </div>
              <div>
                <span className="font-medium">Ministry needs or content questions:</span>{' '}
                <a href="mailto:bwhitney@expositors.org" className="underline hover:text-primary">bwhitney@expositors.org</a>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 text-right">
          <Badge variant="outline" className="text-xs">Thank you for using the TES Church Map</Badge>
        </div>
      </DialogContent>
    </Dialog>
  );
}
