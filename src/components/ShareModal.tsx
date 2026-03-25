import React from 'react';
import { X, Copy, Download, Share2, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeName: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, storeName }) => {
  if (!isOpen) return null;

  const storeUrl = window.location.origin;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(storeUrl);
    alert('Link da loja copiado!');
  };

  const downloadQRCode = () => {
    const svg = document.getElementById('store-qrcode');
    if (svg) {
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);
        const pngFile = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `qrcode-${storeName.toLowerCase().replace(/\s+/g, '-')}.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
      };
      img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="bg-[#ee4d2d] p-6 text-white text-center relative">
          <button onClick={onClose} className="absolute top-4 right-4 p-1 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} />
          </button>
          <div className="w-16 h-16 bg-white rounded-2xl mx-auto mb-4 flex items-center justify-center text-[#ee4d2d] shadow-lg">
            <Share2 size={32} />
          </div>
          <h2 className="text-xl font-black uppercase tracking-tighter">Compartilhar Loja</h2>
          <p className="text-white/80 text-xs font-bold uppercase tracking-widest mt-1">Divulgue seu link para os clientes</p>
        </div>

        <div className="p-8 flex flex-col items-center gap-8">
          {/* QR Code */}
          <div className="bg-white p-4 rounded-2xl shadow-inner border-4 border-gray-50">
            <QRCodeSVG 
              id="store-qrcode"
              value={storeUrl} 
              size={200}
              level="H"
              includeMargin={true}
            />
          </div>

          <div className="w-full space-y-4">
            {/* Link Display */}
            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex items-center justify-between gap-4">
              <div className="flex-1 truncate">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Link da sua loja</p>
                <p className="text-sm font-bold text-gray-700 truncate">{storeUrl}</p>
              </div>
              <button 
                onClick={copyToClipboard}
                className="p-3 bg-white text-[#ee4d2d] rounded-xl shadow-sm hover:shadow-md transition-all active:scale-90 border border-gray-100"
              >
                <Copy size={20} />
              </button>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={downloadQRCode}
                className="flex items-center justify-center gap-2 bg-gray-800 text-white py-4 rounded-2xl font-bold text-sm hover:bg-gray-900 transition-all active:scale-95 shadow-lg"
              >
                <Download size={18} />
                BAIXAR QR
              </button>
              <button 
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: storeName,
                      text: `Confira nossa loja no MEC POP DELY!`,
                      url: storeUrl,
                    });
                  } else {
                    copyToClipboard();
                  }
                }}
                className="flex items-center justify-center gap-2 bg-[#4CAF50] text-white py-4 rounded-2xl font-bold text-sm hover:bg-[#43A047] transition-all active:scale-95 shadow-lg"
              >
                <Share2 size={18} />
                ENVIAR LINK
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 bg-gray-50 text-center">
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
            MEC POP DELY • Link Profissional
          </p>
        </div>
      </div>
    </div>
  );
};
