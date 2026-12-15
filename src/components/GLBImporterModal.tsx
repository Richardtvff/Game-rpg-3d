import React, { useRef, useState } from 'react';
import { Box, Check, RotateCcw, Upload, X } from 'lucide-react';
import { getImplementedMonsterSpecies } from '../game/rpg/MonsterCatalog';
import {
  GLBCategory,
  ImportedAssetSummary,
  MonsterSpeciesId,
} from '../game/types';

interface GLBImporterModalProps {
  isOpen: boolean;
  playerModelLabel: string;
  monsterOverrideLabel: string | null;
  importedPropsCount: number;
  onClose: () => void;
  onImportFile: (
    file: File,
    category: GLBCategory,
    species?: MonsterSpeciesId,
  ) => Promise<ImportedAssetSummary>;
  onRestorePlayer: () => void;
  onRestoreMonsters: () => void;
}

export const GLBImporterModal: React.FC<GLBImporterModalProps> = ({
  isOpen,
  playerModelLabel,
  monsterOverrideLabel,
  importedPropsCount,
  onClose,
  onImportFile,
  onRestorePlayer,
  onRestoreMonsters,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<GLBCategory>('player');
  const [targetSpecies, setTargetSpecies] = useState<MonsterSpeciesId>('slime');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recentImports, setRecentImports] = useState<ImportedAssetSummary[]>([]);

  if (!isOpen) return null;

  const monsterOptions = getImplementedMonsterSpecies();

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      const summary = await onImportFile(
        file,
        category,
        category === 'monster' ? targetSpecies : undefined,
      );
      setRecentImports((prev) => [summary, ...prev].slice(0, 6));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Falha ao carregar GLB: ${err.message}`
          : 'Não foi possível ler o arquivo .glb/.gltf.',
      );
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto custom-scroll rounded-2xl border border-slate-700 bg-[#0f172a] p-5 sm:p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Box className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-lg font-bold">
              Importador Modular de Modelos GLB
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-300 leading-relaxed">
          Carregue arquivos <span className="font-mono-num text-amber-300">.glb</span> ou{' '}
          <span className="font-mono-num text-amber-300">.gltf</span> do Blender (PC ou
          Android). O sistema normaliza pivô no solo, materiais PBR, sombras e animações
          esqueléticas automaticamente.
        </p>

        {/* Category selector */}
        <div className="mt-4">
          <label className="block text-xs font-medium text-slate-400 mb-2">
            Categoria do Asset 3D
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {(
              [
                { id: 'player', label: 'Herói' },
                { id: 'monster', label: 'Monstro' },
                { id: 'building', label: 'Construção' },
                { id: 'weapon', label: 'Arma' },
                { id: 'prop', label: 'Cenário' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`h-9 rounded-lg border text-xs font-semibold transition-colors ${
                  category === tab.id
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Monster Species selector */}
        {category === 'monster' && (
          <div className="mt-3">
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Substituir Espécie de Monstro
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto custom-scroll pr-1">
              {monsterOptions.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTargetSpecies(m.id)}
                  className={`h-9 rounded-lg border px-2 text-xs font-medium truncate transition-colors ${
                    targetSpecies === m.id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-800/50 text-slate-300'
                  }`}
                >
                  #{m.index} {m.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* File Picker / Dropzone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className="mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-900/60 p-5 text-center"
        >
          <Upload className="h-7 w-7 text-sky-400 mb-2" />
          <p className="text-sm font-medium text-slate-200">
            {loading
              ? 'Processando geometria e animações...'
              : 'Arraste um arquivo .glb aqui ou selecione'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Compatível com compressão DRACO e esqueletos glTF 2.0
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-3 h-10 rounded-lg bg-sky-500 px-4 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Carregando...' : 'Escolher Arquivo GLB'}
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-lg border border-rose-500/50 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* Active Slots Summary */}
        <div className="mt-4 space-y-2 border-t border-slate-800 pt-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Personagem ativo:</span>
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-200">{playerModelLabel}</span>
              {playerModelLabel.includes('(GLB)') && (
                <button
                  type="button"
                  onClick={onRestorePlayer}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3 w-3" /> Restaurar
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Monstro GLB:</span>
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-200">
                {monsterOverrideLabel ?? 'Modelos Procedurais'}
              </span>
              {monsterOverrideLabel && (
                <button
                  type="button"
                  onClick={onRestoreMonsters}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3 w-3" /> Restaurar
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Objetos importados no mapa:</span>
            <span className="font-mono-num font-semibold text-slate-200">
              {importedPropsCount}
            </span>
          </div>
        </div>

        {recentImports.length > 0 && (
          <div className="mt-4 border-t border-slate-800 pt-3">
            <p className="text-xs font-medium text-slate-400 mb-2">
              Importados nesta sessão
            </p>
            <div className="space-y-1.5">
              {recentImports.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg bg-slate-900/70 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate font-medium text-slate-200">
                      {item.name}
                    </span>
                  </div>
                  <span className="text-slate-400 shrink-0 ml-2">
                    {item.animationNames.length > 0
                      ? `${item.animationNames.length} animações`
                      : 'Estático'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
