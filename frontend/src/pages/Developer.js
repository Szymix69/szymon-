import React from 'react';
import { 
  Code, 
  Key, 
  Copy,
  ArrowSquareOut,
  Terminal,
  Book
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';

export default function Developer() {
  const apiKey = 'blk_demo_xxxxxxxxxxxxxxxx';

  const copyApiKey = () => {
    navigator.clipboard.writeText(apiKey);
    toast.success('API key copied to clipboard');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Developer</h1>
        <p className="text-zinc-400 mt-1">Access API and developer tools.</p>
      </div>

      {/* API Key */}
      <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
            <Key size={20} className="text-amber-400" />
          </div>
          <div>
            <h2 className="font-outfit font-semibold text-zinc-100">API Key</h2>
            <p className="text-sm text-zinc-500">Use this key to access the BioLink API</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Input
            value={apiKey}
            readOnly
            className="input-default font-mono text-sm"
            data-testid="api-key-input"
          />
          <Button onClick={copyApiKey} className="btn-secondary flex items-center gap-2" data-testid="copy-api-key-btn">
            <Copy size={18} />
            Copy
          </Button>
        </div>
        
        <p className="text-xs text-zinc-500 mt-3">
          Keep this key secret. Do not share it publicly or commit it to version control.
        </p>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <a
          href="#"
          className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 card-interactive flex items-start gap-4"
          data-testid="api-docs-link"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center flex-shrink-0">
            <Book size={24} className="text-blue-400" />
          </div>
          <div className="flex-1">
            <h3 className="font-outfit font-semibold text-zinc-100 mb-1">API Documentation</h3>
            <p className="text-sm text-zinc-500">Learn how to integrate with our API</p>
          </div>
          <ArrowSquareOut size={20} className="text-zinc-500" />
        </a>

        <a
          href="#"
          className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6 card-interactive flex items-start gap-4"
          data-testid="sdk-link"
        >
          <div className="w-12 h-12 rounded-xl bg-violet-500/20 flex items-center justify-center flex-shrink-0">
            <Terminal size={24} className="text-violet-400" />
          </div>
          <div className="flex-1">
            <h3 className="font-outfit font-semibold text-zinc-100 mb-1">SDKs & Libraries</h3>
            <p className="text-sm text-zinc-500">Client libraries for various languages</p>
          </div>
          <ArrowSquareOut size={20} className="text-zinc-500" />
        </a>
      </div>

      {/* Code Example */}
      <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
            <Code size={20} className="text-emerald-400" />
          </div>
          <div>
            <h2 className="font-outfit font-semibold text-zinc-100">Quick Start</h2>
            <p className="text-sm text-zinc-500">Example API request</p>
          </div>
        </div>
        
        <div className="bg-zinc-950 rounded-xl p-4 font-mono text-sm overflow-x-auto">
          <pre className="text-zinc-300">
{`curl -X GET "https://api.biolink.io/v1/profile" \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json"`}
          </pre>
        </div>
      </div>

      {/* Webhooks Coming Soon */}
      <div className="bg-gradient-to-r from-violet-600/20 to-blue-600/20 border border-violet-500/30 rounded-2xl p-6 text-center">
        <Code size={40} className="text-violet-400 mx-auto mb-3" />
        <h3 className="text-lg font-outfit font-semibold text-zinc-100 mb-2">Webhooks Coming Soon</h3>
        <p className="text-zinc-400">Get notified when events happen on your profile.</p>
      </div>
    </div>
  );
}
