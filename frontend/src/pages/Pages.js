import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Plus, 
  Trash, 
  PencilSimple, 
  FileText,
  Eye,
  EyeSlash,
  Globe
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Switch } from '../components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';

const API = process.env.REACT_APP_BACKEND_URL;

export default function Pages() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    content: '',
    enabled: true
  });

  useEffect(() => {
    fetchPages();
  }, []);

  const fetchPages = async () => {
    try {
      const { data } = await axios.get(`${API}/api/pages`, { withCredentials: true });
      setPages(data);
    } catch (error) {
      toast.error('Failed to fetch pages');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!formData.title || !formData.slug || !formData.content) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      await axios.post(`${API}/api/pages`, formData, { withCredentials: true });
      toast.success('Page created');
      setModalOpen(false);
      setFormData({ title: '', slug: '', content: '', enabled: true });
      fetchPages();
    } catch (error) {
      toast.error('Failed to create page');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/api/pages/${id}`, { withCredentials: true });
      toast.success('Page deleted');
      fetchPages();
    } catch (error) {
      toast.error('Failed to delete page');
    }
  };

  const generateSlug = (title) => {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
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
          <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Pages</h1>
          <p className="text-zinc-400 mt-1">Create custom pages for your bio.</p>
        </div>
        <Button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2" data-testid="add-page-btn">
          <Plus size={18} />
          Create Page
        </Button>
      </div>

      {/* Pages List */}
      {pages.length === 0 ? (
        <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-zinc-800/50 flex items-center justify-center mx-auto mb-4">
            <FileText size={32} className="text-zinc-500" />
          </div>
          <h3 className="text-lg font-outfit font-semibold text-zinc-300 mb-2">No pages created yet</h3>
          <p className="text-zinc-500 mb-4">Create custom pages like About, Portfolio, or Contact.</p>
          <Button onClick={() => setModalOpen(true)} className="btn-primary" data-testid="create-first-page-btn">
            Create Your First Page
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pages.map((page) => (
            <div
              key={page.id}
              className={`bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-4 card-interactive ${
                !page.enabled ? 'opacity-50' : ''
              }`}
              data-testid={`page-${page.id}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                  <FileText size={20} className="text-emerald-400" />
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => handleDelete(page.id)}
                    className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 transition-colors"
                    data-testid={`delete-page-${page.id}`}
                  >
                    <Trash size={16} />
                  </button>
                </div>
              </div>
              
              <h3 className="font-medium text-zinc-100 mb-1">{page.title}</h3>
              <p className="text-sm text-zinc-500 flex items-center gap-1">
                <Globe size={14} />
                /{page.slug}
              </p>
              
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-800">
                <span className="text-xs text-zinc-500">
                  {page.enabled ? 'Published' : 'Draft'}
                </span>
                {page.enabled ? (
                  <Eye size={16} className="text-emerald-400" />
                ) : (
                  <EyeSlash size={16} className="text-zinc-500" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Page Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-outfit text-xl">Create Page</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label className="text-zinc-300">Page Title *</Label>
              <Input
                value={formData.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setFormData({ 
                    ...formData, 
                    title,
                    slug: generateSlug(title)
                  });
                }}
                placeholder="About Me"
                className="input-default"
                data-testid="page-title-input"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-300">Slug *</Label>
              <div className="flex items-center gap-2">
                <span className="text-zinc-500">/</span>
                <Input
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="about-me"
                  className="input-default"
                  data-testid="page-slug-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-300">Content *</Label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Write your page content here..."
                className="input-default min-h-[150px] resize-none"
                data-testid="page-content-input"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-zinc-300">Publish Page</Label>
              <Switch
                checked={formData.enabled}
                onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                data-testid="page-enabled-toggle"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1 btn-secondary">
                Cancel
              </Button>
              <Button onClick={handleAdd} className="flex-1 btn-primary" data-testid="save-page-btn">
                Create Page
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
