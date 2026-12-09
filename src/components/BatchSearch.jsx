"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Search, Check, ChevronDown } from "lucide-react";

import { useProducts } from "@/context/CatalogContext";

export default function BatchSearch() {
  const products = useProducts();
  // Real batch numbers from WooCommerce COA Manager.
  const BATCH_NUMBERS = useMemo(
    () => [
      ...new Set(
        products
          .flatMap((product) => product.certificates || [])
          .map((record) => record.lot)
          .filter(Boolean),
      ),
    ],
    [products],
  );
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const formRef = useRef(null);

  const filteredBatches = BATCH_NUMBERS.filter((batch) =>
    batch.toLowerCase().includes(query.trim().toLowerCase()),
  );

  // Close dropdown when clicking outside.

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!formRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleClickOutside);

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
    };
  }, []);

  const handleSelect = (batch) => {
    setQuery(batch);
    setIsOpen(false);
  };

  return (
    <form
      ref={formRef}
      action="/coa"
      className="relative z-30 mt-5"
      onSubmit={() => setIsOpen(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setIsOpen(false);
        }
      }}
    >
      <label
        htmlFor="verification-batch"
        className="text-text font-sans text-sm font-semibold"
      >
        Have a different lot?
      </label>

      {/* SEARCH AND DROPDOWN WRAPPER */}

      <div className="relative mt-2">
        <div className="verify-search">
          <Search
            aria-hidden="true"
            size={18}
            className="ml-3 shrink-0 text-[#9fb3c4]"
          />

          <input
            id="verification-batch"
            name="q"
            type="text"
            value={query}
            autoComplete="off"
            placeholder="Enter batch number"
            onFocus={() => setIsOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value.toUpperCase());
              setIsOpen(true);
            }}
            className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm outline-none sm:text-base"
          />

          <button
            type="button"
            aria-label="Show batch numbers"
            aria-expanded={isOpen}
            aria-controls="batch-suggestions"
            onClick={() => setIsOpen((current) => !current)}
            className="text-primary/50 hover:bg-primary/5 mr-1 flex size-7 shrink-0 items-center justify-center rounded-full transition-colors sm:mr-2"
          >
            <ChevronDown
              size={17}
              className={`transition-transform duration-200 ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <button
            type="submit"
            disabled={!query.trim()}
            className="btn-primary h-11 shrink-0 gap-1.5 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:text-sm"
          >
            Find report
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </div>

        {/* DROPDOWN */}

        {isOpen && (
          <div
            id="batch-suggestions"
            className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-[#DCE8ED] bg-white shadow-[0_12px_40px_rgba(15,35,65,0.15)]"
          >
            {/* DROPDOWN HEADER */}

            <div className="flex items-center justify-between gap-3 border-b border-[#EDF2F4] bg-[#F8FAFC] px-4 py-3">
              <span className="text-primary/60 text-[10px] font-semibold tracking-wider uppercase sm:text-[11px]">
                Available batch numbers
              </span>

              <span className="text-muted text-xs">
                {filteredBatches.length} results
              </span>
            </div>

            {/* MATCHING BATCH NUMBERS */}

            <div className="max-h-[240px] overflow-y-auto overscroll-contain p-1.5">
              {filteredBatches.length > 0 ? (
                filteredBatches.map((batch) => (
                  <button
                    key={batch}
                    type="button"
                    onClick={() => handleSelect(batch)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-[#EDF5FA] ${
                      query === batch ? "bg-[#EDF5FA]" : ""
                    }`}
                  >
                    <span className="text-primary font-mono text-xs font-medium sm:text-sm">
                      {batch}
                    </span>

                    {query === batch && (
                      <Check size={16} className="text-primary shrink-0" />
                    )}
                  </button>
                ))
              ) : (
                <div className="flex flex-col items-center px-4 py-6 text-center">
                  <Search size={22} className="text-primary/30 mb-2" />

                  <p className="text-primary text-sm font-medium">
                    No matching batches
                  </p>

                  <p className="text-muted mt-1 text-xs">
                    Try entering a different batch number.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* FORMAT EXAMPLE */}

      <p className="text-muted mt-2 px-1 text-xs">
        Example:{" "}
        <span className="text-primary font-mono font-medium">
          {BATCH_NUMBERS[0] || "DEMO-001-1"}
        </span>
      </p>
    </form>
  );
}
