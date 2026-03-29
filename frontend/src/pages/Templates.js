import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Layout, Check, Lock } from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const API = process.env.REACT_APP_BACKEND_URL;

export default function Templates() {
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const { data } = await axios.get(`${API}/api/templates`, { withCredentials: true });
      setTemplates(data);
    } catch (error) {
      toast.error('Failed to fetch templates');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (templateId) => {
    setApplying(true);
    try {
      await axios.post(`${API}/api/templates/${templateId}/apply`, {}, { withCredentials: true });
      setSelectedTemplate(templateId);
      toast.success('Template applied successfully');
    } catch (error) {
      if (error.response?.status === 404) {
        toast.error('Premium template - upgrade to use this template');
      } else {
        toast.error('Failed to apply template');
      }
    } finally {
      setApplying(false);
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
      <div>
        <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Templates</h1>
        <p className="text-zinc-400 mt-1">Choose a template for your bio page.</p>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map((template) => (
          <div
            key={template.id}
            className={`bg-zinc-900/50 backdrop-blur-xl border rounded-2xl overflow-hidden card-interactive ${
              selectedTemplate === template.id ? 'border-violet-500' : 'border-zinc-800/50'
            }`}
            data-testid={`template-${template.id}`}
          >
            {/* Preview Image */}
            <div className="relative aspect-video bg-zinc-800">
              <img
                src={template.preview_image}
                alt={template.name}
                className="w-full h-full object-cover"
              />
              {template.is_premium && (
                <div className="absolute top-3 right-3 bg-amber-500 text-black text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                  <Lock size={12} weight="fill" />
                  Premium
                </div>
              )}
              {selectedTemplate === template.id && (
                <div className="absolute inset-0 bg-violet-500/20 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-violet-500 flex items-center justify-center">
                    <Check size={24} weight="bold" className="text-white" />
                  </div>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-outfit font-semibold text-zinc-100">{template.name}</h3>
                <div className="flex gap-2">
                  {Object.values(template.colors || {}).map((color, index) => (
                    <div
                      key={index}
                      className="w-5 h-5 rounded-full ring-2 ring-zinc-700"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
              
              <Button
                onClick={() => handleApply(template.id)}
                disabled={applying || template.is_premium}
                className={`w-full ${
                  template.is_premium 
                    ? 'btn-secondary cursor-not-allowed' 
                    : selectedTemplate === template.id 
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white' 
                      : 'btn-primary'
                }`}
                data-testid={`apply-template-${template.id}`}
              >
                {template.is_premium ? (
                  <>
                    <Lock size={16} className="mr-2" />
                    Unlock with Premium
                  </>
                ) : selectedTemplate === template.id ? (
                  <>
                    <Check size={16} className="mr-2" />
                    Applied
                  </>
                ) : (
                  'Apply Template'
                )}
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Premium CTA */}
      <div className="bg-gradient-to-r from-violet-600/20 to-blue-600/20 border border-violet-500/30 rounded-2xl p-6 text-center">
        <Layout size={40} className="text-violet-400 mx-auto mb-3" />
        <h3 className="text-lg font-outfit font-semibold text-zinc-100 mb-2">Want more templates?</h3>
        <p className="text-zinc-400 mb-4">Unlock all premium templates with a subscription.</p>
        <Button className="btn-primary" data-testid="unlock-templates-btn">
          Upgrade to Premium
        </Button>
      </div>
    </div>
  );
}
