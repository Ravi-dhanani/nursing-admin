"use client";

import { Post } from "@/app/api/post/route";
import { SynopsisItem } from "@/app/api/synopsis/route";
import MyPdfViewer from "@/app/content/components/MyPdfViewer";
import { useLanguage } from "@/common/LanguageContext";
import Loading from "@/common/Loading";
import NoData from "@/common/NoData";
import { usePaymentStatus } from "@/common/usePaymentStatus";
import { usePremiumAccess } from "@/common/usePremiumAccess";
import { useQuetionsContextHook } from "@/hooks/QuetionsHook";
import { useEffect, useRef, useState } from "react";

export default function Synopsis() {
  const { paramsId } = useQuetionsContextHook();
  const { language } = useLanguage();

  const [synopsisList, setSynopsisList] = useState<SynopsisItem[]>([]);

  // WordPress post ID
  const [activeItem, setActiveItem] = useState<string | null>(null);

  // PDF URL
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);

  const [activeUnitId, setActiveUnitId] = useState<string | null>(null);

  const [post, setPost] = useState<Post | null>(null);

  const [loadingSynopsis, setLoadingSynopsis] = useState(true);
  const [loadingPost, setLoadingPost] = useState(false);

  const [synopsisLimit, setSynopsisLimit] = useState<number | null>(null);

  const [mobileTab, setMobileTab] = useState<"units" | "content">("units");

  const [userMobile, setUserMobile] = useState("");
  const [iapId, setIapId] = useState("");

  const hasFetchedSynopsis = useRef(false);

  // ----------------------------------
  // LocalStorage
  // ----------------------------------

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("user");

      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);

        if (parsedUser?.a3_phone_number) {
          setUserMobile(String(parsedUser.a3_phone_number));
        }
      }

      const storedIapId = localStorage.getItem("iapid");

      if (storedIapId) {
        setIapId(storedIapId);
      }

      const storedLimit = localStorage.getItem("free-synopsis-limit");

      if (storedLimit !== null) {
        setSynopsisLimit(Number(storedLimit));
      }
    } catch (error) {
      console.error("Error reading localStorage:", error);
    }
  }, []);

  // ----------------------------------
  // Premium Access
  // ----------------------------------

  const { hasAccess } = usePremiumAccess(userMobile, iapId);
  const { isPaid } = usePaymentStatus(userMobile);

  const userHasPaid = Boolean(hasAccess || isPaid);

  // ----------------------------------
  // Fetch Synopsis List
  // ----------------------------------

  useEffect(() => {
    if (!paramsId || hasFetchedSynopsis.current) return;

    hasFetchedSynopsis.current = true;

    const load = async () => {
      try {
        setLoadingSynopsis(true);

        const res = await fetch(`/api/synopsis?synopsisId=${paramsId}`);

        if (!res.ok) {
          throw new Error("Failed to fetch synopsis");
        }

        const data: SynopsisItem[] = await res.json();

        const sortedData = [...data].sort((a, b) => {
          return Number(a.a1_unit_number) - Number(b.a1_unit_number);
        });

        setSynopsisList(sortedData);

        if (sortedData.length > 0) {
          setActiveUnitId(sortedData[0].objectId);
        }
      } catch (error) {
        console.error("Error fetching synopsis list:", error);
      } finally {
        setLoadingSynopsis(false);
      }
    };

    load();
  }, [paramsId]);

  // ----------------------------------
  // Select WordPress Content OR PDF
  // ----------------------------------

  useEffect(() => {
    if (!activeUnitId || synopsisList.length === 0) {
      setActiveItem(null);
      setActivePdfUrl(null);
      return;
    }

    const selectedItem = synopsisList.find(
      (item) => item.objectId === activeUnitId,
    );

    if (!selectedItem) return;

    const languageLink =
      language === "English"
        ? selectedItem.eng1_synp_link
        : selectedItem.guj1_synp_link;

    // If WordPress link exists, load WordPress content.
    if (languageLink) {
      setActiveItem(languageLink);
      setActivePdfUrl(null);
    } else {
      // Otherwise load PDF.
      setActiveItem(null);
      setActivePdfUrl(selectedItem.p1_pdf_file?.url);
    }

    setPost(null);
  }, [activeUnitId, synopsisList, language]);

  // ----------------------------------
  // Fetch WordPress Post
  // ----------------------------------

  useEffect(() => {
    if (!activeItem) {
      setPost(null);
      setLoadingPost(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        setLoadingPost(true);
        setPost(null);

        const res = await fetch(
          `/api/post?id=${encodeURIComponent(activeItem)}`,
        );

        if (!res.ok) {
          throw new Error("Failed to fetch WordPress post");
        }

        const data: Post = await res.json();

        if (!cancelled) {
          setPost(data);
        }
      } catch (error) {
        console.error("Error fetching WordPress post:", error);

        if (!cancelled) {
          setPost(null);
        }
      } finally {
        if (!cancelled) {
          setLoadingPost(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [activeItem]);

  // ----------------------------------
  // Active Unit & Premium Lock
  // ----------------------------------

  const activeIndex = synopsisList.findIndex(
    (item) => item.objectId === activeUnitId,
  );

  const isActiveLocked =
    !userHasPaid &&
    synopsisLimit !== null &&
    activeIndex !== -1 &&
    activeIndex >= synopsisLimit;

  // ----------------------------------
  // Open Content in New Tab
  // ----------------------------------

  const openContentInNewTab = () => {
    if (isActiveLocked) return;

    // PDF Viewer
    if (activePdfUrl) {
      const newWindow = window.open(activePdfUrl, "_blank");

      if (!newWindow) {
        alert("Please allow pop-ups to open content.");
      }

      return;
    }

    // WordPress HTML Content
    const htmlContent = post?.content?.rendered;

    if (!htmlContent) return;

    const newWindow = window.open("", "_blank");

    if (!newWindow) {
      alert("Please allow pop-ups to open content.");
      return;
    }

    newWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Synopsis Content</title>

          <meta
            name="viewport"
            content="width=device-width, initial-scale=1"
          />

          <style>
          @media print {
  body * {
    visibility: hidden !important;
  }

  body::before {
    content: "Printing is disabled for MY NURSING APP.";
    visibility: visible !important;
    display: block;
    font-size: 24px;
    text-align: center;
    padding: 100px 20px;
  }

  @page {
    size: A4;
    margin: 0;
  }
}
            * {
              box-sizing: border-box;
            }

             html, body {
               margin: 0;
               padding: 0;
               width: 100%;
               min-height: 100%;
               font-family: sans-serif;
               background: #fff;
               user-select: none;
             }

             body {
               padding: 20px;
             }
             #content-wrapper {
               width: 100%;
               position: relative;
             }

             #content {
               width: 60%;
               transform-origin: top left;
               transition: transform 0.2s ease;
               overflow-wrap: anywhere;
               word-break: break-word;
             }

             #content img {
               max-width: 100%;
               height: auto;
             }

             #content table {
               max-width: 100%;
               display: block;
             }

             #content pre {
             max-width: 100%;
             overflow-x: auto;
               white-space: pre-wrap;
               overflow-wrap: anywhere;
           }


            .zoom-controls {
              position: fixed;
              right: 20px;
              bottom: 20px;
              display: flex;
              flex-direction: column;
              gap: 10px;
              z-index: 9999;
            }

            .zoom-btn {
              width: 50px;
              height: 50px;
              border: none;
              border-radius: 50%;
              background: #00858a;
              color: white;
              font-size: 24px;
              cursor: pointer;
              box-shadow: 0 4px 10px rgba(0,0,0,0.2);
            }

            @media (max-width: 600px) {
              body {
                padding: 10px;
              }

              .zoom-controls {
                right: 12px;
                bottom: 12px;
              }
            }
          </style>
        </head>

        <body oncontextmenu="return false">

          <div id="content-wrapper">
            <div id="content">
              ${htmlContent}
            </div>
          </div>

          <div class="zoom-controls">
            <button class="zoom-btn" onclick="zoomIn()">+</button>
            <button class="zoom-btn" onclick="zoomOut()">−</button>
          </div>

          <script>
            let scale = 1;

            function applyZoom() {
              const content = document.getElementById("content");
              const wrapper = document.getElementById("content-wrapper");

              if (!content || !wrapper) return;

              content.style.transform = "scale(" + scale + ")";

              wrapper.style.height =
                Math.ceil(content.offsetHeight * scale) + "px";
            }

            function zoomIn() {
              scale = Math.min(2, scale + 0.1);
              applyZoom();
            }

            function zoomOut() {
              scale = Math.max(0.5, scale - 0.1);
              applyZoom();
            }

            window.addEventListener("resize", applyZoom);

            window.addEventListener("load", () => {
              applyZoom();

              document.querySelectorAll("#content img").forEach(img => {
                img.addEventListener("load", applyZoom);
              });
            });

          
document.addEventListener("keydown", function(e) {
  const key = e.key.toLowerCase();

  if (
    (e.ctrlKey && ["c", "u", "s", "p"].includes(key)) ||
    (e.metaKey && ["c", "u", "s", "p"].includes(key)) ||
    e.key === "F12"
  ) {
    e.preventDefault();
    e.stopPropagation();
    return false;
  }
});

          </script>

        </body>
      </html>
    `);

    newWindow.document.close();
  };

  // ----------------------------------
  // Loading
  // ----------------------------------

  if (loadingSynopsis) {
    return <Loading />;
  }

  // ----------------------------------
  // UI
  // ----------------------------------

  return (
    <>
      {synopsisList.length > 0 ? (
        <div className="flex h-[calc(100vh-140px)] flex-col overflow-hidden rounded-sm border md:h-[calc(100vh-200px)] md:flex-row">
          {/* MOBILE TAB BAR */}

          <div className="flex border-b bg-gray-100 md:hidden">
            <button
              onClick={() => setMobileTab("units")}
              className={`flex-1 py-2.5 text-center text-sm font-semibold transition-colors ${
                mobileTab === "units"
                  ? "border-b-2 border-primary bg-white text-primary"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Units ({synopsisList.length})
            </button>

            <button
              onClick={() => setMobileTab("content")}
              className={`flex-1 py-2.5 text-center text-sm font-semibold transition-colors ${
                mobileTab === "content"
                  ? "border-b-2 border-primary bg-white text-primary"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Content
            </button>
          </div>

          {/* LEFT SIDE - UNITS */}

          <div
            className={`w-full overflow-y-auto border-r bg-gray-50 md:w-1/3 ${
              mobileTab === "units" ? "block" : "hidden md:block"
            }`}
          >
            <div className="sticky top-0 z-10 hidden border-b bg-white p-3 font-semibold md:block">
              Units
            </div>

            {synopsisList.map((item, index) => {
              const isLocked =
                !userHasPaid &&
                synopsisLimit !== null &&
                index >= synopsisLimit;

              const unitName =
                language === "English"
                  ? item.eng1_synp_title
                  : item.guj1_synp_title;

              const languageLink =
                language === "English"
                  ? item.eng1_synp_link
                  : item.guj1_synp_link;

              const hasPdf = Boolean(item.p1_pdf_file);

              return (
                <div key={item.objectId} className="border-b">
                  <div
                    onClick={() => {
                      if (isLocked) return;

                      setActiveUnitId(item.objectId);
                      setMobileTab("content");
                    }}
                    className={`flex items-center justify-between gap-3 p-3 text-sm transition ${
                      activeUnitId === item.objectId
                        ? "bg-primary font-medium text-white"
                        : "hover:bg-gray-200"
                    } ${
                      isLocked
                        ? "cursor-not-allowed"
                        : "cursor-pointer select-none"
                    }`}
                  >
                    <span className="flex-1">{unitName}</span>

                    {isLocked ? (
                      <span className="shrink-0 rounded-full bg-gray-200 px-2 py-1 text-xs font-semibold text-gray-700">
                        🔒 Locked
                      </span>
                    ) : !languageLink && hasPdf ? (
                      <span className="shrink-0 rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">
                        PDF
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* RIGHT SIDE - CONTENT */}

          <div
            className={`relative w-full overflow-y-auto bg-white p-4 md:w-2/3 md:p-5 ${
              mobileTab === "content" ? "block" : "hidden md:block"
            }`}
          >
            {/* HEADER */}

            {!activePdfUrl && (
              <div className="sticky top-0 z-20 flex w-full items-center justify-between bg-white py-1">
                <button
                  onClick={() => setMobileTab("units")}
                  className="rounded-lg bg-primary px-3 py-1.5 text-xs text-white transition sm:text-sm md:hidden"
                >
                  ← Back to Units
                </button>

                {loadingPost && (
                  <div className="absolute left-0 top-0 h-1 w-full overflow-hidden bg-gray-200">
                    <div className="animate-progress h-full w-1/2 bg-primary" />
                  </div>
                )}
                <button
                  disabled={
                    isActiveLocked ||
                    (!activePdfUrl && !post?.content?.rendered)
                  }
                  onClick={openContentInNewTab}
                  className={`ml-auto rounded-lg px-3 py-1.5 text-xs text-white transition sm:text-sm md:px-4 md:py-2 ${
                    isActiveLocked ||
                    (!activePdfUrl && !post?.content?.rendered)
                      ? "cursor-not-allowed bg-gray-400 opacity-80"
                      : "bg-primary hover:bg-primary/90"
                  }`}
                >
                  {isActiveLocked
                    ? "🔒 Locked"
                    : activePdfUrl
                      ? "Open PDF in New Tab"
                      : "Open in New Tab"}
                </button>
              </div>
            )}

            {/* MAIN CONTENT */}

            {isActiveLocked ? (
              <div className="flex h-64 flex-col items-center justify-center space-y-2 text-center">
                <span className="text-3xl">🔒</span>

                <p className="text-sm font-semibold text-gray-700">
                  This content is part of the premium plan.
                </p>

                <p className="text-xs text-gray-500">
                  Please subscribe to unlock all units.
                </p>
              </div>
            ) : loadingPost ? (
              <div className="flex h-64 items-center justify-center">
                <Loading />
              </div>
            ) : activePdfUrl ? (
              /* PDF VIEWER */

              <MyPdfViewer key={activePdfUrl} pdfUrl={activePdfUrl} />
            ) : post?.content?.rendered ? (
              /* WORDPRESS HTML CONTENT */

              <div
                className="pointer-events-none mt-4 select-none"
                style={{
                  WebkitUserSelect: "none",
                  MozUserSelect: "none",
                  msUserSelect: "none",
                  userSelect: "none",
                }}
                dangerouslySetInnerHTML={{
                  __html: post.content.rendered,
                }}
              />
            ) : (
              <div className="flex h-40 flex-col items-center justify-center gap-2 text-sm text-gray-500">
                <span>No content available</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <NoData title="No Synopsis Available" />
      )}
    </>
  );
}
