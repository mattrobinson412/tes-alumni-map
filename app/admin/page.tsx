'use client';

import React, { useState, useEffect, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { ChurchMarker, Category } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Edit3, Trash2, Plus, LogOut, MapPin } from 'lucide-react';

export default function AdminPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [markers, setMarkers] = useState<ChurchMarker[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingMarker, setEditingMarker] = useState<ChurchMarker | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<ChurchMarker>>({});
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [visibleCategories, setVisibleCategories] = useState<Set<Category>>(new Set(['campus', 'alumni', 'needs']));
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    country: '',
    website: '',
    category: 'campus' as Category,
    contact: '',
    description: '',
  });
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const toggleCategory = (category: Category) => {
    const newSet = new Set(visibleCategories);
    if (newSet.has(category)) {
      newSet.delete(category);
    } else {
      newSet.add(category);
    }
    // Prevent empty filter
    setVisibleCategories(newSet.size > 0 ? newSet : new Set(['campus', 'alumni', 'needs']));
  };

  // Auth check and fetch
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.email) {
        router.push('/');
        return;
      }

      const { data: adminData } = await supabase
        .from('admins')
        .select('id')
        .eq('email', session.user.email)
        .single();

      if (!adminData) {
        showNotification('error', 'Access denied. Admin privileges required.');
        router.push('/');
        return;
      }

      setIsAdmin(true);
      fetchMarkers();
    };

    checkAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        router.push('/');
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [router]);

  const fetchMarkers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('church_markers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching markers:', error);
      showNotification('error', 'Failed to fetch churches.');
    } else if (data) {
      setMarkers(data as ChurchMarker[]);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.address) {
      showNotification('error', 'Please fill required fields.');
      return;
    }

    // Geocode address to get lat/lng + structured location fields
    let lat: number;
    let lng: number;
    let geoData: any;
    try {
      const geoResponse = await fetch('/api/geocode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: formData.address }),
      });
      geoData = await geoResponse.json();
      if (geoData.error) {
        showNotification('error', geoData.error);
        return;
      }
      lat = geoData.lat;
      lng = geoData.lng;
    } catch (err) {
      showNotification('error', 'Failed to geocode address.');
      return;
    }

    const markerData = {
      name: formData.name,
      address: formData.address,
      city: formData.city || geoData.city || null,
      state: formData.state || geoData.state || null,
      postal_code: formData.postal_code || geoData.postal_code || null,
      country: formData.country || geoData.country || null,
      website: formData.website || null,
      lat,
      lng,
      category: formData.category,
      contact: formData.contact || null,
      description: formData.description || null,
    };

    let error;
    if (editingMarker) {
      // Update
      const { error: updateError } = await supabase
        .from('church_markers')
        .update(markerData)
        .eq('id', editingMarker.id);
      error = updateError;
    } else {
      // Insert
      const { error: insertError } = await supabase
        .from('church_markers')
        .insert([markerData]);
      error = insertError;
    }

    if (error) {
      console.error('Error saving marker:', error);
      showNotification('error', 'Failed to save church. Check RLS policies or console.');
    } else {
      setIsDialogOpen(false);
      setEditingMarker(null);
      resetForm();
      fetchMarkers();
      showNotification('success', editingMarker ? 'Church updated successfully!' : 'Church added successfully!');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      city: '',
      state: '',
      postal_code: '',
      country: '',
      website: '',
      category: 'campus' as Category,
      contact: '',
      description: '',
    });
  };

  const handleEdit = (marker: ChurchMarker) => {
    setEditingId(marker.id);
    setEditData({ ...marker });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditData({});
  };

  const saveEditing = async () => {
    if (!editingId || !editData.name || !editData.address) {
      showNotification('error', 'Name and address are required.');
      return;
    }

    let lat = (editData.lat as number) || 0;
    let lng = (editData.lng as number) || 0;
    let geoData: any;

    // Re-geocode address for accuracy and location fields
    try {
      const geoResponse = await fetch('/api/geocode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: editData.address }),
      });
      geoData = await geoResponse.json();
      if (!geoData.error) {
        lat = geoData.lat;
        lng = geoData.lng;
      }
    } catch (err) {
      showNotification('error', 'Geocoding failed, using existing coordinates.');
    }

    const updateData = {
      name: editData.name,
      address: editData.address,
      city: editData.city || (geoData?.city || null),
      state: editData.state || (geoData?.state || null),
      postal_code: editData.postal_code || (geoData?.postal_code || null),
      country: editData.country || (geoData?.country || null),
      website: editData.website || null,
      lat,
      lng,
      category: editData.category,
      contact: editData.contact || null,
      description: editData.description || null,
    };

    const { error } = await supabase
      .from('church_markers')
      .update(updateData)
      .eq('id', editingId);

    if (error) {
      console.error('Error updating marker:', error);
      showNotification('error', 'Failed to update church.');
    } else {
      showNotification('success', 'Church updated successfully!');
      setEditingId(null);
      setEditData({});
      fetchMarkers();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this church?')) return;

    const { error } = await supabase
      .from('church_markers')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Delete error:', error);
      showNotification('error', 'Failed to delete. ' + error.message);
    } else {
      fetchMarkers();
      showNotification('success', 'Church deleted successfully.');
    }
  };

  const openAddDialog = () => {
    setEditingMarker(null);
    resetForm();
    setIsDialogOpen(true);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const filteredMarkers = markers.filter((m) =>
    visibleCategories.has(m.category as Category)
  );

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin h-8 w-8 mx-auto mb-4 border-4 border-primary border-t-transparent rounded-full"></div>
            <p>Verifying admin access...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-background">
      <header className="border-b bg-card p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
              <MapPin className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">Manage TES Church Markers</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Badge variant="secondary">Admin Mode</Badge>
            <Button onClick={handleSignOut} variant="outline" size="sm" className="gap-2">
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6">
        {notification && (
          <div className={`mb-6 p-4 rounded-lg border text-sm ${notification.type === 'success' ? 'bg-green-100 border-green-400 text-green-800' : 'bg-red-100 border-red-400 text-red-800'}`}>
            {notification.message}
          </div>
        )}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Church Markers</CardTitle>
              <CardDescription>CRUD operations for church locations in the map database. Lat/Lng auto-calculated from address using Nominatim.</CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger>
                <Button onClick={openAddDialog} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add Church
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>{editingMarker ? 'Edit Church' : 'Add New Church'}</DialogTitle>
                  <DialogDescription>
                    {editingMarker ? 'Update the church information.' : 'Enter details for the new church marker.'}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Address *</Label>
                    <Input
                      id="address"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state">State</Label>
                      <Input
                        id="state"
                        value={formData.state}
                        onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="postal_code">Postal Code</Label>
                      <Input
                        id="postal_code"
                        value={formData.postal_code}
                        onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="country">Country</Label>
                      <Input
                        id="country"
                        value={formData.country}
                        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="website">Website</Label>
                    <Input
                      id="website"
                      value={formData.website}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      placeholder="https://example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ...formData, category: value as Category })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="campus">Campus</SelectItem>
                        <SelectItem value="alumni">Alumni</SelectItem>
                        <SelectItem value="needs">Needs</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact">Contact</Label>
                    <Input
                      id="contact"
                      value={formData.contact}
                      onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                      placeholder="(305) 555-0123"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Additional info or needs..."
                      rows={3}
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => { setIsDialogOpen(false); setEditingMarker(null); resetForm(); }}>
                      Cancel
                    </Button>
                    <Button type="submit" className="flex-1">
                      {editingMarker ? 'Update Church' : 'Add Church'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            {/* Category Filter */}
            <div className="flex flex-wrap gap-2 mb-4">
              {(['campus', 'alumni', 'needs'] as Category[]).map((cat) => (
                <Badge
                  key={cat}
                  variant={visibleCategories.has(cat) ? 'default' : 'secondary'}
                  className="cursor-pointer hover:bg-primary/90 transition-colors"
                  onClick={() => toggleCategory(cat)}
                >
                  {cat}
                </Badge>
              ))}
              <span className="text-xs text-muted-foreground self-center ml-auto">
                Showing {filteredMarkers.length} of {markers.length}
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center">Loading churches...</div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>State</TableHead>
                      <TableHead>Zip</TableHead>
                      <TableHead>Website</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMarkers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                          No churches found. Add some to get started.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredMarkers.map((marker) => {
                        const isEditing = editingId === marker.id;
                        return (
                          <Fragment key={marker.id}>
                            {/* Summary Row - Always visible */}
                            <TableRow className={isEditing ? 'bg-muted/50' : ''}>
                              <TableCell className="font-medium">
                                {marker.name}
                              </TableCell>
                              <TableCell>
                                <Badge variant={marker.category === 'campus' ? 'default' : marker.category === 'alumni' ? 'secondary' : 'destructive'}>
                                  {marker.category}
                                </Badge>
                              </TableCell>
                              <TableCell className="max-w-[200px]">
                                <span className="line-clamp-2">{marker.address}</span>
                              </TableCell>
                              <TableCell>
                                {marker.city || '-'}
                              </TableCell>
                              <TableCell>
                                {marker.state || '-'}
                              </TableCell>
                              <TableCell>
                                {marker.postal_code || '-'}
                              </TableCell>
                              <TableCell>
                                {marker.website ? (
                                  <a href={marker.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-xs">Visit</a>
                                ) : (
                                  '-'
                                )}
                              </TableCell>
                              <TableCell>
                                {marker.contact || '-'}
                              </TableCell>
                              <TableCell className="max-w-[150px]">
                                <span className="line-clamp-2 text-xs text-muted-foreground">{marker.description || '-'}</span>
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleEdit(marker)}
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleDelete(marker.id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>

                            {/* Expanded Edit Form Row */}
                            {isEditing && (
                              <TableRow>
                                <TableCell colSpan={10} className="p-6 bg-muted/30 border-t">
                                  <div className="text-sm font-medium mb-4 flex items-center gap-2">
                                    <Edit3 className="h-4 w-4" /> Editing: {marker.name}
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Name */}
                                    <div className="space-y-1">
                                      <Label htmlFor={`name-${marker.id}`}>Name</Label>
                                      <Input
                                        id={`name-${marker.id}`}
                                        value={editData.name || ''}
                                        onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                                      />
                                    </div>

                                    {/* Category */}
                                    <div className="space-y-1">
                                      <Label htmlFor={`category-${marker.id}`}>Category</Label>
                                      <Select
                                        value={editData.category || 'campus'}
                                        onValueChange={(value) => setEditData({ ...editData, category: value as Category })}
                                      >
                                        <SelectTrigger id={`category-${marker.id}`}>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="campus">Campus</SelectItem>
                                          <SelectItem value="alumni">Alumni</SelectItem>
                                          <SelectItem value="needs">Needs</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>

                                    {/* Address */}
                                    <div className="space-y-1 md:col-span-2">
                                      <Label htmlFor={`address-${marker.id}`}>Address</Label>
                                      <Input
                                        id={`address-${marker.id}`}
                                        value={editData.address || ''}
                                        onChange={(e) => setEditData({ ...editData, address: e.target.value })}
                                      />
                                    </div>

                                    {/* City, State, Zip */}
                                    <div className="space-y-1">
                                      <Label htmlFor={`city-${marker.id}`}>City</Label>
                                      <Input
                                        id={`city-${marker.id}`}
                                        value={editData.city || ''}
                                        onChange={(e) => setEditData({ ...editData, city: e.target.value })}
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <Label htmlFor={`state-${marker.id}`}>State</Label>
                                      <Input
                                        id={`state-${marker.id}`}
                                        value={editData.state || ''}
                                        onChange={(e) => setEditData({ ...editData, state: e.target.value })}
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <Label htmlFor={`postal-${marker.id}`}>Zip / Postal Code</Label>
                                      <Input
                                        id={`postal-${marker.id}`}
                                        value={editData.postal_code || ''}
                                        onChange={(e) => setEditData({ ...editData, postal_code: e.target.value })}
                                      />
                                    </div>

                                    {/* Website, Contact */}
                                    <div className="space-y-1">
                                      <Label htmlFor={`website-${marker.id}`}>Website</Label>
                                      <Input
                                        id={`website-${marker.id}`}
                                        value={editData.website || ''}
                                        onChange={(e) => setEditData({ ...editData, website: e.target.value })}
                                        placeholder="https://example.com"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <Label htmlFor={`contact-${marker.id}`}>Contact</Label>
                                      <Input
                                        id={`contact-${marker.id}`}
                                        value={editData.contact || ''}
                                        onChange={(e) => setEditData({ ...editData, contact: e.target.value })}
                                        placeholder="(305) 555-0123"
                                      />
                                    </div>

                                    {/* Description - full width */}
                                    <div className="space-y-1 md:col-span-2">
                                      <Label htmlFor={`desc-${marker.id}`}>Description</Label>
                                      <Textarea
                                        id={`desc-${marker.id}`}
                                        value={editData.description || ''}
                                        onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                                        placeholder="Additional info, service times, or special needs..."
                                        className="min-h-[100px] resize-y"
                                        rows={3}
                                      />
                                    </div>
                                  </div>

                                  <div className="flex gap-3 mt-6 pt-4 border-t">
                                    <Button onClick={saveEditing} className="gap-2">
                                      <Edit3 className="h-4 w-4" /> Save Changes
                                    </Button>
                                    <Button variant="outline" onClick={cancelEditing}>
                                      Cancel
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                          </Fragment>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-6 text-xs text-muted-foreground text-center">
          Changes here will reflect on the main map. Addresses are automatically geocoded to lat/lng + location fields using Nominatim (free OSM service).
          Click Edit to expand full form below each row. Category filters and notifications enabled.
        </div>
      </div>
    </div>
  );
}
