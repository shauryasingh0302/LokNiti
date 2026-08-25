"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card } from "@repo/ui/components/card";
import { Badge } from "@repo/ui/components/badge";
import { Spinner } from "@repo/ui/components/spinner";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { MapPin, ExternalLink, Navigation } from "lucide-react";
import { listChallenges, type Challenge } from "../../../lib/api";
import { statusLabel, titleCase } from "../../../lib/format";

export default function MapPage() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchDistrict, setSearchDistrict] = useState("");

  useEffect(() => {
    listChallenges()
      .then(setChallenges)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Filter challenges that have coordinates
  const geocodedChallenges = useMemo(() => {
    return challenges.filter(
      (c) =>
        c.location.latitude !== null &&
        c.location.longitude !== null &&
        (!searchDistrict.trim() ||
          c.location.district.toLowerCase().includes(searchDistrict.toLowerCase()))
    );
  }, [challenges, searchDistrict]);

  return (
    <main className="flex flex-1 flex-col gap-6 bg-background p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Geographic Issue Map</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Explore geolocated civic challenges and identify hotspots in your district.
        </p>
      </div>

      <div className="flex max-w-sm gap-2">
        <Input
          placeholder="Filter by district..."
          value={searchDistrict}
          onChange={(e) => setSearchDistrict(e.target.value)}
          className="rounded-sm"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner className="size-6 text-muted-foreground" />
        </div>
      ) : geocodedChallenges.length === 0 ? (
        <Card className="rounded-sm border-dashed border-2 p-8 text-center">
          <MapPin className="mx-auto h-8 w-8 text-muted-foreground opacity-50" />
          <h3 className="mt-2 font-medium">No geolocated issues found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            No issues matching the filter have latitude and longitude coordinates.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {geocodedChallenges.map((c) => {
            const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${c.location.latitude},${c.location.longitude}`;
            return (
              <Card key={c.id} className="rounded-sm border border-border p-5 shadow-none flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">{c.reference}</span>
                    <Badge variant="outline" className="capitalize">
                      {statusLabel(c.status)}
                    </Badge>
                  </div>
                  <h3 className="font-semibold text-slate-900 mt-2 line-clamp-1">{c.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Category: {titleCase(c.analysis.domain)}
                  </p>
                  <p className="text-sm text-slate-700 mt-2 flex items-start gap-1">
                    <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-slate-400" />
                    <span>
                      {c.location.locality}, {c.location.district}
                    </span>
                  </p>
                  <div className="mt-3 text-xs text-slate-500 bg-slate-50 p-2 rounded-sm font-mono flex items-center justify-between">
                    <span>Lat: {c.location.latitude?.toFixed(5)}</span>
                    <span>Lng: {c.location.longitude?.toFixed(5)}</span>
                  </div>
                </div>

                <div className="mt-4 flex gap-2 border-t pt-3">
                  <Button asChild size="sm" variant="outline" className="w-full text-xs rounded-sm">
                    <Link href={`/challenges/${c.id}`}>View Thread</Link>
                  </Button>
                  <Button asChild size="sm" variant="secondary" className="w-full text-xs rounded-sm">
                    <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1">
                      <ExternalLink className="h-3 w-3" /> Map Link
                    </a>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
