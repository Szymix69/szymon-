import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  Plus, 
  Trash, 
  PencilSimple, 
  Link as LinkIcon,
  DotsSixVertical,
  Eye,
  Globe,
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';

const API = process.env.REACT_APP_BACKEND_URL;

// Sortable Link Item Component
function SortableLinkItem({ link, onEdit, onDelete, onToggle }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: link.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-4 card-interactive ${
        !link.enabled ? 'opacity-50' : ''
      } ${isDragging ? 'z-50 shadow-xl' : ''}`}
      data-testid={`link-item-${link.id}`}
    >
      <div className="flex items-center gap-4">
        {/* Drag Handle */}
        <button
          {...attributes}
          {...listeners}
          className="p-1 text-zinc-500 hover:text-zinc-300 cursor-grab active:cursor-grabbing touch-none"
          data-testid={`drag-handle-${link.id}`}
        >
          <DotsSixVertical size={20} />
        </button>

        {/* Icon */}
        <div className="w-10 h-10 rounded-lg bg-zinc-800/50 flex items-center justify-center flex-shrink-0">
          <Globe size={20} className="text-violet-400" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="font-medium text-zinc-100 truncate">{link.title}</p>
          <p className="text-sm text-zinc-500 truncate">{link.url}</p>
        </div>

        {/* Clicks */}
        <div className="hidden sm:flex items-center gap-1 text-zinc-500 text-sm">
          <Eye size={16} />
          <span>{link.clicks || 0}</span>
        </div>

        {/* Toggle */}
        <Switch
          checked={link.enabled}
          onCheckedChange={() => onToggle(link)}
          data-testid={`toggle-link-${link.id}`}
        />

        {/* Actions */}
        <div className="flex gap-1">
          <button
            onClick={() => onEdit(link)}
            className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
            data-testid={`edit-link-${link.id}`}
          >
            <PencilSimple size={18} />
          </button>
          <button
            onClick={() => onDelete(link.id)}
            className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 transition-colors"
            data-testid={`delete-link-${link.id}`}
          >
            <Trash size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Links() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    url: '',
    icon: 'link',
    enabled: true
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchLinks();
  }, []);

  const fetchLinks = async () => {
    try {
      const { data } = await axios.get(`${API}/api/links`, { withCredentials: true });
      setLinks(data);
    } catch (error) {
      toast.error('Failed to fetch links');
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = useCallback(async (event) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = links.findIndex((link) => link.id === active.id);
      const newIndex = links.findIndex((link) => link.id === over.id);

      const newLinks = arrayMove(links, oldIndex, newIndex);
      setLinks(newLinks);

      // Save new order to backend
      try {
        await axios.post(
          `${API}/api/links/reorder`,
          { link_ids: newLinks.map(l => l.id) },
          { withCredentials: true }
        );
        toast.success('Links reordered');
      } catch (error) {
        toast.error('Failed to save order');
        fetchLinks(); // Revert on error
      }
    }
  }, [links]);

  const handleOpenModal = (link = null) => {
    if (link) {
      setEditingLink(link);
      setFormData({
        title: link.title,
        url: link.url,
        icon: link.icon || 'link',
        enabled: link.enabled
      });
    } else {
      setEditingLink(null);
      setFormData({ title: '', url: '', icon: 'link', enabled: true });
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.title || !formData.url) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      if (editingLink) {
        await axios.put(`${API}/api/links/${editingLink.id}`, formData, { withCredentials: true });
        toast.success('Link updated');
      } else {
        await axios.post(`${API}/api/links`, { ...formData, order: links.length }, { withCredentials: true });
        toast.success('Link added');
      }
      setModalOpen(false);
      fetchLinks();
    } catch (error) {
      toast.error('Failed to save link');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/api/links/${id}`, { withCredentials: true });
      toast.success('Link deleted');
      fetchLinks();
    } catch (error) {
      toast.error('Failed to delete link');
    }
  };

  const handleToggle = async (link) => {
    try {
      await axios.put(`${API}/api/links/${link.id}`, { enabled: !link.enabled }, { withCredentials: true });
      fetchLinks();
    } catch (error) {
      toast.error('Failed to update link');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Links</h1>
          <p className="text-zinc-400 mt-1">Drag and drop to reorder your links.</p>
        </div>
        <Button onClick={() => handleOpenModal()} className="btn-primary flex items-center gap-2" data-testid="add-link-btn">
          <Plus size={18} />
          Add Link
        </Button>
      </div>

      {/* Links List */}
      {links.length === 0 ? (
        <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-zinc-800/50 flex items-center justify-center mx-auto mb-4">
            <LinkIcon size={32} className="text-zinc-500" />
          </div>
          <h3 className="text-lg font-outfit font-semibold text-zinc-300 mb-2">No links added yet</h3>
          <p className="text-zinc-500 mb-4">Add links to display them on your bio page.</p>
          <Button onClick={() => handleOpenModal()} className="btn-primary" data-testid="add-first-link-btn">
            Add Your First Link
          </Button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={links.map(l => l.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {links.map((link) => (
                <SortableLinkItem
                  key={link.id}
                  link={link}
                  onEdit={handleOpenModal}
                  onDelete={handleDelete}
                  onToggle={handleToggle}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Add/Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="font-outfit text-xl">
              {editingLink ? 'Edit Link' : 'Add Link'}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label className="text-zinc-300">Title *</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="My Website"
                className="input-default"
                data-testid="link-title-input"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-300">URL *</Label>
              <Input
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="https://example.com"
                className="input-default"
                data-testid="link-url-input"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-zinc-300">Enabled</Label>
              <Switch
                checked={formData.enabled}
                onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                data-testid="link-enabled-toggle"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1 btn-secondary">
                Cancel
              </Button>
              <Button onClick={handleSave} className="flex-1 btn-primary" data-testid="save-link-btn">
                {editingLink ? 'Save Changes' : 'Add Link'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
