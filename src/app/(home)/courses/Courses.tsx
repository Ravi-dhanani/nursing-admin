"use client";

import { CourseType } from "@/app/api/courses/route";
import { useLanguage } from "@/common/LanguageContext";
import NoData from "@/common/NoData";
import { createSlug } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Courses() {
  const router = useRouter();

  const [activeTag, setActiveTag] = useState<string>("");
  const [activeSubject, setActiveSubject] = useState<string>("");

  const { language } = useLanguage();

  const [courses, setCourses] = useState<CourseType[]>([]);
  const [loading, setLoading] = useState(true);

  // =========================
  // Fetch Courses
  // =========================
  useEffect(() => {
    const loadCourses = async () => {
      try {
        setLoading(true);

        const res = await fetch("/api/courses");

        if (!res.ok) {
          throw new Error("Failed to fetch courses");
        }

        const data = await res.json();

        setCourses(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Error loading courses:", error);
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };

    loadCourses();
  }, []);

  // =========================
  // Restore Session
  // =========================
  useEffect(() => {
    const savedTag = sessionStorage.getItem("activeTag");
    const savedSubject = sessionStorage.getItem("activeSubject");

    if (savedTag) {
      setActiveTag(savedTag);
    }

    if (savedSubject) {
      setActiveSubject(savedSubject);
    }
  }, []);

  // =========================
  // Unique Tags
  // =========================
  const uniqueTags = [
    ...new Set(
      courses.map((item: CourseType) => item.o9_course_tag).filter(Boolean),
    ),
  ];

  // =========================
  // Selected Tag
  // =========================
  const selectedTag = activeTag || uniqueTags[0] || "";

  // =========================
  // Filter Courses
  // =========================
  const filteredCourses = courses.filter(
    (item: CourseType) => item.o9_course_tag === selectedTag,
  );

  // =========================
  // Handle Tag Change
  // =========================
  const handleTagChange = (tag: string) => {
    setActiveTag(tag);
    setActiveSubject("");

    sessionStorage.setItem("activeTag", tag);
    sessionStorage.removeItem("activeSubject");
  };

  // =========================
  // Handle Subject Click
  // =========================
  const handleSubjectClick = (subject: CourseType) => {
    sessionStorage.setItem("activeTag", selectedTag);
    sessionStorage.setItem("activeSubject", subject.objectId);

    localStorage.setItem(
      "free-videos-limit",
      JSON.stringify(subject.o5_free_videos),
    );

    localStorage.setItem("free-mcq-limit", JSON.stringify(subject.o3_free_mcq));

    localStorage.setItem(
      "free-synopsis-limit",
      JSON.stringify(subject.o4_free_synopsis),
    );

    localStorage.setItem(
      "subjectName",
      JSON.stringify({
        english: subject.eng1_course_name,
        gujrati: subject.guj1_course_name,
      }),
    );

    localStorage.setItem(
      "subjectId",
      JSON.stringify({
        english: subject.eng2_course_desc,
        gujrati: subject.guj2_course_desc,
      }),
    );

    const subjectName =
      language === "English"
        ? subject.eng1_course_name
        : subject.guj1_course_name;

    router.push(
      `/courses/subject/${subject.objectId}?iapid=${
        subject.o1_course_iap_id
      }&name=${createSlug(
        subjectName,
      )}&course_name=${encodeURIComponent(subject.o9_course_tag)}`,
    );
  };

  return (
    <div className="min-h-[100dvh] bg-gray-100">
      {!loading && courses.length === 0 ? (
        <main className="grid h-dvh w-full place-items-center overflow-hidden bg-white px-4">
          <NoData title="No Courses Available" />
        </main>
      ) : (
        <div className="flex min-h-[100dvh] flex-col md:flex-row">
          {/* =====================================================
            SIDEBAR
        ====================================================== */}
          <div className="w-full border-b bg-gray-200 p-3 md:sticky md:top-0 md:h-[100dvh] md:w-80 md:overflow-y-auto md:border-b-0 md:border-r md:p-4">
            <div className="flex gap-3 overflow-x-auto md:flex-col md:space-y-3 md:overflow-visible">
              {loading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-10 min-w-[150px] animate-pulse rounded-md bg-gray-300 md:w-full"
                    />
                  ))
                : uniqueTags.map((tag, index) => (
                    <button
                      key={index}
                      onClick={() => handleTagChange(tag)}
                      className={`min-w-[200px] rounded-md border px-4 py-3 text-left transition-all md:w-full ${
                        activeTag
                          ? activeTag === tag
                            ? "border-l-4 border-primary bg-white font-semibold text-primary shadow"
                            : "bg-white hover:bg-gray-100"
                          : index === 0
                            ? "border-l-4 border-primary bg-white font-semibold text-primary shadow"
                            : "bg-white hover:bg-gray-100"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
            </div>
          </div>

          {/* =====================================================
            CONTENT
        ====================================================== */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-3xl space-y-4">
              {!loading && selectedTag && (
                <h2 className="text-lg font-semibold text-gray-700 sm:text-xl">
                  {selectedTag}
                </h2>
              )}

              {loading ? (
                <div className="space-y-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="animate-pulse rounded-md border bg-white px-5 py-4"
                    >
                      <div className="h-4 w-1/2 rounded bg-gray-300" />
                    </div>
                  ))}
                </div>
              ) : filteredCourses.length === 0 ? (
                <div className="grid min-h-[60vh] w-full place-items-center">
                  <NoData title="No Materials Details Available" />
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredCourses.map((subject: CourseType) => (
                    <div
                      key={subject.objectId}
                      onClick={() => handleSubjectClick(subject)}
                      className={`group cursor-pointer rounded-lg border bg-white px-5 py-4 shadow-sm transition-all duration-300 sm:px-6 ${
                        activeSubject === subject.objectId
                          ? "border-primary text-primary shadow-md"
                          : "hover:-translate-y-1 hover:border-primary hover:text-primary hover:shadow-md"
                      }`}
                    >
                      <span className="select-none text-sm font-medium sm:text-base">
                        {language === "English"
                          ? subject.eng1_course_name
                          : subject.guj1_course_name}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
