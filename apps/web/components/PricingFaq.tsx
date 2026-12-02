"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, CircleHelp } from "lucide-react";

import { cn } from "@/lib/utils";

/** The pricing pages' questions: one open at a time, the first on arrival. */
export const PricingFaq = ({ heading, items }: { heading: string; items: { question: string; answer: string }[] }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="flex w-full flex-col items-center bg-white px-4 py-14 dark:bg-card sm:px-6 sm:py-20">
      <div className="flex w-full max-w-[1280px] flex-col items-center gap-12">
        <h2 className="text-center text-3xl font-semibold leading-[1.25] tracking-[-0.4px] text-[#101828] dark:text-foreground sm:text-[40px] rtl:text-2xl rtl:sm:text-[34px]">
          {heading}
        </h2>

        <div className="flex w-full max-w-[695px] flex-col gap-4">
          {items.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div key={faq.question} className="flex w-full flex-col drop-shadow-[0px_1px_1px_rgba(29,41,61,0.05)]">
                <button
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  className={cn(
                    "flex w-full items-center gap-6 border border-[#e5e7eb] px-4 py-5 text-left transition-colors dark:border-border sm:px-6 rtl:text-right",
                    isOpen ? "rounded-t-xl bg-[#f3f4f6] dark:bg-muted" : "rounded-xl bg-white hover:bg-[#f9fafb] dark:bg-card dark:hover:bg-background",
                  )}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <CircleHelp className={cn("size-5 shrink-0", isOpen ? "text-[#101828] dark:text-foreground" : "text-[#4a5565] dark:text-muted-foreground")} />
                    <span className={cn("text-base font-medium", isOpen ? "text-[#101828] dark:text-foreground" : "text-[#4a5565] dark:text-muted-foreground")}>
                      {faq.question}
                    </span>
                  </span>
                  {isOpen ? (
                    <ChevronUp className="size-5 shrink-0 text-[#4a5565] dark:text-muted-foreground" />
                  ) : (
                    <ChevronDown className="size-5 shrink-0 text-[#4a5565] dark:text-muted-foreground" />
                  )}
                </button>
                {isOpen && (
                  <div className="rounded-b-xl border-x border-b border-[#e5e7eb] bg-white px-4 py-5 dark:border-border dark:bg-card sm:px-6">
                    <p className="text-base text-[#4a5565] dark:text-muted-foreground">{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
