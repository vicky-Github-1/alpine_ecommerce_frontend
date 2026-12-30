import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Download, LoaderCircle, Printer, RotateCcw, X } from "lucide-react";
import { toast } from "react-toastify";
import type { ApiOrder } from "../api/client";
import LoadingSpinner from "./LoadingSpinner";
import { createInvoicePdf } from "../utils/invoicePdf";

interface InvoiceDrawerProps {
  order: ApiOrder;
  onClose: () => void;
}

const animationDuration = 300;
const downloadLoaderDuration = 800;

export default function InvoiceDrawer({ order, onClose }: InvoiceDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [pdfLoaded, setPdfLoaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const closeTimer = useRef<number | null>(null);
  const downloadTimer = useRef<number | null>(null);

  const closeDrawer = useCallback(() => {
    if (closeTimer.current !== null) return;
    setIsOpen(false);
    closeTimer.current = window.setTimeout(onClose, animationDuration);
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = window.requestAnimationFrame(() => setIsOpen(true));
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDrawer();
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeDrawer]);

  useEffect(() => {
    let active = true;
    let generatedUrl = "";
    setLoading(true);
    setError("");
    setPdfUrl("");
    setPdfLoaded(false);

    const frame = window.requestAnimationFrame(() => {
      void createInvoicePdf(order)
        .then((blob) => {
          if (!active) return;
          generatedUrl = URL.createObjectURL(blob);
          setPdfUrl(generatedUrl);
          setLoading(false);
        })
        .catch((generationError: unknown) => {
          console.error("Unable to generate invoice PDF.", generationError);
          if (active) {
            setError("The invoice PDF could not be generated. Please try again.");
            setLoading(false);
          }
        });
    });

    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      if (generatedUrl) URL.revokeObjectURL(generatedUrl);
    };
  }, [order, retryKey]);

  useEffect(
    () => () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
      if (downloadTimer.current !== null) window.clearTimeout(downloadTimer.current);
    },
    [],
  );

  const downloadInvoice = () => {
    if (!pdfUrl || downloading) return;
    setDownloading(true);

    downloadTimer.current = window.setTimeout(() => {
      const safeOrderId = order.reference.replace(/[^A-Za-z0-9._-]/g, "-");
      const anchor = document.createElement("a");
      anchor.href = pdfUrl;
      anchor.download = `Alpine-Invoice-${safeOrderId}.pdf`;
      anchor.click();
      setDownloading(false);
    }, downloadLoaderDuration);
  };

  const printInvoice = () => {
    try {
      const printWindow = iframeRef.current?.contentWindow;
      if (!printWindow || !pdfLoaded) {
        toast.error("Invoice preview is still loading.");
        return;
      }
      printWindow.focus();
      printWindow.print();
    } catch (printError) {
      console.error("Unable to print invoice.", printError);
      toast.error("Could not open the invoice print dialog.");
    }
  };

    return (
    <div
      className={`fixed inset-0 z-[100] transition-[visibility] duration-300 ${
        isOpen ? "visible" : "invisible"
      }`}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        tabIndex={isOpen ? 0 : -1}
        aria-label="Close invoice preview"
        onClick={closeDrawer}
        className={`absolute inset-0 h-full w-full bg-[#032f27]/55 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Invoice preview for order ${order.reference}`}
        className={`absolute right-0 top-0 flex h-[100dvh] w-full flex-col bg-[#fbfaf6] shadow-2xl transition-transform duration-300 ease-out sm:max-w-[760px] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex flex-wrap items-center gap-3 border-b border-[#063d32]/10 px-4 py-3 sm:px-6 sm:py-4">
          <div className="order-1 min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9a7750]">Alpine · Invoice</p>
            <h2 className="mt-1 break-words font-serif text-base text-[#063d32] sm:text-xl">
              Order {order.reference}
            </h2>
          </div>

          {/* Mobile: full-width second row. Desktop: same row. */}
          <div className="order-3 flex w-full gap-2 md:order-2 md:w-auto">
            <button
              type="button"
              onClick={downloadInvoice}
              disabled={!pdfUrl || loading || downloading}
              aria-busy={downloading}
              className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#063d32] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#125b48] disabled:cursor-not-allowed disabled:opacity-50 md:flex-none"
            >
              {downloading ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Download size={15} />
              )}
              {downloading ? "Downloading..." : "Download PDF"}
            </button>
            <button
              type="button"
              onClick={printInvoice}
              disabled={!pdfUrl || loading}
              className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#063d32]/20 px-4 py-2.5 text-sm font-semibold text-[#063d32] hover:bg-[#eef2e9] disabled:cursor-not-allowed disabled:opacity-50 md:flex-none"
            >
              <Printer size={15} />
              Print
            </button>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close invoice preview"
            className="order-2 shrink-0 rounded-lg p-2 text-[#063d32] hover:bg-[#eef2e9] md:order-3"
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-5">
          {loading ? (
            <div className="flex flex-col items-center gap-3 text-sm text-gray-500">
              <LoadingSpinner size={28} label="Generating invoice PDF" />
              Generating invoice preview...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 px-4 text-center">
              <AlertCircle size={28} className="text-red-700" />
              <p className="text-sm text-red-800">{error}</p>
              <button
                type="button"
                onClick={() => setRetryKey((current) => current + 1)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#063d32] px-4 py-2 text-sm font-semibold text-white"
              >
                <RotateCcw size={15} />
                Try again
              </button>
            </div>
          ) : pdfUrl ? (
            <>
              <iframe
                ref={iframeRef}
                title={`Invoice PDF for order ${order.reference}`}
                src={`${pdfUrl}#toolbar=0&navpanes=0&view=FitH`}
                onLoad={() => setPdfLoaded(true)}
                className="min-h-0 w-full flex-1 rounded-lg border border-[#063d32]/10 bg-white shadow-sm"
              />
              <a
                href={pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-semibold text-[#063d32] underline md:hidden"
              >
                Preview nahi dikh raha? Open PDF
              </a>
            </>
          ) : (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <LoaderCircle size={18} className="animate-spin" />
              Preparing invoice...
            </div>
          )}
        </div>
      </aside>
    </div>
  );

}