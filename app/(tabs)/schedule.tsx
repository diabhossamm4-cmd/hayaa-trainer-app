/**
 * Schedule Screen
 * Request Details | Change Request | Session Report
 */

import {
  fetchNotifications,
  selectUnreadCount,
} from "@/store/slices/notificationsSlice";
import { Ionicons } from "@expo/vector-icons";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectUser } from "@/store/slices/authSlice";
import {
  fetchTodaySessions,
  fetchUpcomingSessions,
  selectTodaySessions,
  selectUpcomingSessions,
  submitSessionReport,
} from "@/store/slices/sessionsSlice";
import {
  createRequest,
  deleteRequest,
  fetchMoreRequests,
  fetchRequests,
  selectTrainerRequests,
  selectTrainerRequestsCurrentPage,
  selectTrainerRequestsHasMore,
  selectTrainerRequestsLoading,
  selectTrainerRequestsLoadingMore,
  updateRequest,
} from "@/store/slices/trainerRequestsSlice";
import { TrainerRequest, getLocalizedName } from "@/store/types";

// ── Types ──────────────────────────────────────────────────────

type FilterTab = "change-requests" | "reports";
type Mode = "list" | "create" | "edit";

/** بيانات request بعد التحويل للـ UI */
interface RequestRow {
  id: string;
  text: string;
  date: string;
  status: string;
  sessionId: string;
  sessionLabel: string;
  sessionStatus: string;
}

/** بيانات الملف المختار */
interface PickedFile {
  name: string;
  uri: string;
  mimeType?: string;
  size?: number;
}

// ── Constants ──────────────────────────────────────────────────

const ACTION_OPTIONS = [
  "Postpone Session",
  "Cancel Session",
  "Reschedule Session",
] as const;

type ActionOption = (typeof ACTION_OPTIONS)[number];

const ACTION_LABELS_AR: Record<ActionOption, string> = {
  "Postpone Session": "تأجيل الجلسة",
  "Cancel Session": "إلغاء الجلسة",
  "Reschedule Session": "إعادة جدولة الجلسة",
};

/** تحديد لون الـ status badge */
const statusColor = (status: string) => {
  const s = status.toLowerCase();
  if (s === "approved" || s === "accepted")
    return { bg: "#DCFCE7", text: "#16A34A" };
  if (s === "rejected" || s === "cancelled")
    return { bg: "#FEE2E2", text: "#DC2626" };
  return { bg: "#C4800022", text: "#C48000" }; // pending default
};

// ── Component ──────────────────────────────────────────────────

export default function ScheduleScreen() {
  const { i18n } = useTranslation();
  const isArabic = i18n.language === "ar";
  const dispatch = useAppDispatch();
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();
  const unreadCount = useAppSelector(selectUnreadCount);

  // ── UI state ────────────────────────────────────────────────
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>("change-requests");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Shared selected ID (عرض + تعديل) ───────────────────────
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // ── Change Request tab ──────────────────────────────────────
  const [mode, setMode] = useState<Mode>("list");
  const [actionType, setActionType] = useState<ActionOption | "">("");
  const [reason, setReason] = useState("");
  const [sessionIdInput, setSessionIdInput] = useState("");
  const [sessionIdLabel, setSessionIdLabel] = useState("");
  const [showRequestSessionPicker, setShowRequestSessionPicker] =
    useState(false);

  // ── Session Report tab ──────────────────────────────────────
  const [reportNotes, setReportNotes] = useState("");
  const [reportSessionId, setReportSessionId] = useState("");
  const [reportSessionLabel, setReportSessionLabel] = useState("");
  const [pickedFile, setPickedFile] = useState<PickedFile | null>(null);
  const [showSessionPicker, setShowSessionPicker] = useState(false);

  // ── Redux ───────────────────────────────────────────────────
  const user = useAppSelector(selectUser);
  const requests = useAppSelector(selectTrainerRequests);
  const isLoading = useAppSelector(selectTrainerRequestsLoading);
  const isLoadingMore = useAppSelector(selectTrainerRequestsLoadingMore);
  const hasMore = useAppSelector(selectTrainerRequestsHasMore);
  const currentPage = useAppSelector(selectTrainerRequestsCurrentPage);
  const todaySessions = useAppSelector(selectTodaySessions);
  const upcomingSessions = useAppSelector(selectUpcomingSessions);

  // ── Init ────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchRequests(undefined));
    dispatch(fetchTodaySessions(undefined));
    dispatch(fetchUpcomingSessions(undefined));
    dispatch(fetchNotifications());
  }, [dispatch]);

  // ── Pull to refresh ─────────────────────────────────────────
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await dispatch(fetchRequests(undefined));
    } finally {
      setRefreshing(false);
    }
  };

  const handleLoadMore = () => {
    if (!isLoadingMore && hasMore) {
      dispatch(fetchMoreRequests(currentPage + 1));
    }
  };

  // ── Map API → UI rows ────────────────────────────────────────
  const requestRows: RequestRow[] = useMemo(() => {
    if (!Array.isArray(requests) || requests.length === 0) return [];
    return (requests as TrainerRequest[]).map((item, idx) => {
      const req = item.request;
      const text =
        typeof req === "string"
          ? req
          : (req as any)?.en || (req as any)?.ar || "Request";
      const session = (item as any)?.session;
      const programTitle =
        session?.program?.title ||
        session?.program?.name?.en ||
        session?.program?.name?.ar ||
        "";
      const sessionDate = session?.session_date || "";
      const sessionLabel = programTitle
        ? `${programTitle}${sessionDate ? " · " + sessionDate : ""}`
        : item.session_id;
      return {
        id: String(item.id ?? idx),
        text,
        date: item.created_at || new Date().toISOString(),
        status: item.status || "pending",
        sessionId: item.session_id || "",
        sessionLabel,
        sessionStatus: session?.status || "",
      };
    });
  }, [requests]);

  const selectedRow = useMemo(
    () => requestRows.find((r) => r.id === selectedId) ?? null,
    [requestRows, selectedId],
  );

  // ── Helpers ──────────────────────────────────────────────────

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString(
      i18n.language === "ar" ? "ar-EG" : "en-US",
      { month: "short", day: "numeric", year: "numeric" },
    );

  const getDynamicGreeting = () => {
    const h = new Date().getHours();
    if (isArabic) {
      if (h < 12) return "صباح الخير";
      if (h < 17) return "مساء الخير";
      return "مساء النور";
    }
    if (h < 12) return "Good Morning";
    if (h < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const formatHeaderDate = () =>
    new Date().toLocaleDateString(isArabic ? "ar-EG" : "en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });

  // ── Form helpers ─────────────────────────────────────────────

  const resetEditForm = () => {
    setActionType("");
    setReason("");
    setSessionIdInput("");
    setSessionIdLabel("");
    setSelectedId(null);
  };

  /** فتح وضع التعديل وتحميل بيانات الـ row */
  const openEdit = (row: RequestRow) => {
    setSelectedId(row.id);
    setReason(row.text);
    setSessionIdInput(row.sessionId);
    setSessionIdLabel(row.sessionId ? `Session ${row.sessionId}` : "");
    setActionType("");
    setMode("edit");
  };

  /** بناء نص الـ request المرسل للـ API */
  const buildRequestText = () =>
    actionType ? `[${actionType}] ${reason.trim()}` : reason.trim();

  // ── File picker ──────────────────────────────────────────────

  const handleFilePick = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf"],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets?.length) {
        const asset = result.assets[0];
        setPickedFile({
          name: asset.name,
          uri: asset.uri,
          mimeType: asset.mimeType ?? undefined,
          size: asset.size ?? undefined,
        });
      }
    } catch (e) {
      console.log("File pick error:", e);
    }
  };

  // ── API handlers ─────────────────────────────────────────────

  const handleSubmitRequest = async () => {
    if (!actionType)
      return Alert.alert(
        isArabic ? "خطأ" : "Error",
        isArabic ? "الرجاء اختيار نوع الإجراء" : "Please select an action type",
      );
    if (!reason.trim())
      return Alert.alert(
        isArabic ? "خطأ" : "Error",
        isArabic ? "الرجاء إدخال السبب" : "Please enter a reason",
      );
    if (!sessionIdInput)
      return Alert.alert(
        isArabic ? "خطأ" : "Error",
        isArabic ? "الرجاء اختيار جلسة" : "Please select a session",
      );
    if (!user?.id)
      return Alert.alert(
        isArabic ? "خطأ" : "Error",
        isArabic ? "انتهت صلاحية الجلسة" : "User session expired",
      );

    setIsSubmitting(true);
    try {
      const text = buildRequestText();
      const result = await dispatch(
        createRequest({
          session_id: sessionIdInput,
          trainer_id: String(user.id),
          request: { ar: text, en: text },
        }),
      );
      if (createRequest.fulfilled.match(result)) {
        Alert.alert(
          isArabic ? "نجاح" : "Success",
          isArabic ? "تم إرسال الطلب بنجاح" : "Request submitted successfully",
        );
        resetEditForm();
        dispatch(fetchRequests(undefined));
        setMode("list");
      } else {
        Alert.alert(
          isArabic ? "خطأ" : "Error",
          String(
            result.payload ?? (isArabic ? "فشل الإرسال" : "Failed to submit"),
          ),
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateRequest = async () => {
    if (!selectedId) return;
    if (!reason.trim())
      return Alert.alert(
        isArabic ? "خطأ" : "Error",
        isArabic ? "الرجاء إدخال السبب" : "Please enter a reason",
      );

    setIsSubmitting(true);
    try {
      const text = buildRequestText();
      const result = await dispatch(
        updateRequest({
          requestId: selectedId,
          data: {
            session_id: selectedRow?.sessionId,
            request: { ar: text, en: text },
          },
        }),
      );
      if (updateRequest.fulfilled.match(result)) {
        Alert.alert(
          isArabic ? "نجاح" : "Success",
          isArabic ? "تم تحديث الطلب" : "Request updated",
        );
        resetEditForm();
        setMode("list");
      } else {
        Alert.alert(
          isArabic ? "خطأ" : "Error",
          String(
            result.payload ?? (isArabic ? "فشل التحديث" : "Failed to update"),
          ),
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRequest = async () => {
    if (!selectedId) return;
    Alert.alert(
      isArabic ? "تأكيد" : "Confirm",
      isArabic ? "حذف هذا الطلب؟" : "Delete this request?",
      [
        { text: isArabic ? "إلغاء" : "Cancel", style: "cancel" },
        {
          text: isArabic ? "حذف" : "Delete",
          style: "destructive",
          onPress: async () => {
            setIsSubmitting(true);
            try {
              const result = await dispatch(deleteRequest(selectedId));
              if (deleteRequest.fulfilled.match(result)) {
                resetEditForm();
                setMode("list");
              } else {
                Alert.alert(
                  isArabic ? "خطأ" : "Error",
                  String(
                    result.payload ??
                      (isArabic ? "فشل الحذف" : "Failed to delete"),
                  ),
                );
              }
            } finally {
              setIsSubmitting(false);
            }
          },
        },
      ],
    );
  };

  const handleUploadReport = async () => {
    if (!reportSessionId)
      return Alert.alert(
        isArabic ? "خطأ" : "Error",
        isArabic ? "الرجاء اختيار جلسة" : "Please select a session",
      );
    if (!reportNotes.trim())
      return Alert.alert(
        isArabic ? "خطأ" : "Error",
        isArabic ? "الرجاء إدخال ملاحظات" : "Please enter notes",
      );
    if (reportNotes.trim().length < 10)
      return Alert.alert(
        isArabic ? "خطأ" : "Error",
        isArabic
          ? "يجب أن تكون الملاحظات 10 أحرف على الأقل"
          : "Notes must be at least 10 characters",
      );

    setIsSubmitting(true);
    try {
      const result = await dispatch(
        submitSessionReport({
          sessionId: reportSessionId.trim(),
          notes: reportNotes.trim(),
          achievements: [],
          clientPerformance: 0,
          mediaUrls: pickedFile ? [pickedFile.uri] : [],
          submittedAt: new Date().toISOString(),
        }),
      );
      if (submitSessionReport.fulfilled.match(result)) {
        Alert.alert(
          isArabic ? "نجاح" : "Success",
          isArabic ? "تم رفع التقرير بنجاح" : "Report uploaded successfully",
        );
        setReportNotes("");
        setReportSessionId("");
        setReportSessionLabel("");
        setPickedFile(null);
      } else {
        Alert.alert(
          isArabic ? "خطأ" : "Error",
          String(
            result.payload ?? (isArabic ? "فشل الرفع" : "Failed to upload"),
          ),
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Shared UI pieces ─────────────────────────────────────────

  const StatusBadge = ({ status }: { status: string }) => {
    const { bg, text } = statusColor(status);
    return (
      <View
        style={{ backgroundColor: bg }}
        className="rounded-full px-2 py-[2px]"
      >
        <Text
          style={{ color: text }}
          className="text-[11px] font-medium capitalize"
        >
          {status}
        </Text>
      </View>
    );
  };

  const ActionChips = () => (
    <View className="flex-row flex-wrap gap-2 mb-2.5">
      {ACTION_OPTIONS.map((opt) => (
        <TouchableOpacity
          key={opt}
          onPress={() => setActionType(actionType === opt ? "" : opt)}
          className={`px-3 py-1.5 rounded-full border ${
            actionType === opt
              ? "bg-[#2563EB] border-[#2563EB]"
              : "bg-white border-[#D1D5DB]"
          }`}
        >
          <Text
            className={`text-[11px] font-medium ${
              actionType === opt ? "text-white" : "text-[#374151]"
            }`}
          >
            {isArabic ? ACTION_LABELS_AR[opt] : opt}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  // ── Tab 1: Change Request ────────────────────────────────────

  const renderList = () => (
    <View className="px-4">
      <View className="flex-row items-center justify-between mb-5">
        <Text className="text-[16px] font-bold text-[#1F2937]">
          {isArabic ? "الطلبات والتقارير" : "Requests & Reports"}
        </Text>
        <TouchableOpacity
          onPress={() => {
            resetEditForm();
            setMode("create");
          }}
          className="flex-row items-center bg-[#b1d3ff98] px-3 py-1.5 rounded-full"
        >
          <Ionicons name="add" size={18} color="#2563EB" />
          <Text className="text-[15px] text-[#2563EB] font mr-1">
            {isArabic ? "إضافة جديد" : "New Request"}
          </Text>
        </TouchableOpacity>
      </View>

      {requestRows.length === 0 ? (
        <View className="items-center py-10 bg-[#F9FAFB] rounded-2xl">
          <Ionicons name="document-text-outline" size={40} color="#D1D5DB" />
          <Text className="mt-3 text-[13px] text-[#9CA3AF]">
            {isArabic ? "لا توجد طلبات بعد" : "No requests yet"}
          </Text>
        </View>
      ) : (
        <>
          {requestRows.map((row) => (
            <View
              key={row.id}
              // className="bg-white rounded-2xl shadow shadow-black/10 mb-3 overflow-hidden"
            >
              <View className="flex-row shadow shadow-black/10 rounded-2xl rounded-l mb-6 border border-l-transparent border-[#8cb8ed]">
                <View
                  style={{ backgroundColor: statusColor(row.status).text }}
                  className="w-1"
                />
                <View className="flex-1 px-3.5 py-3">
                  <Text
                    className="text-[12.5px] font-semibold text-[#1F2937]"
                    numberOfLines={2}
                  >
                    {row.text}
                  </Text>
                  {/* {row.sessionLabel ? (
                    <Text className="text-[10px] text-[#2563EB] mt-0.5" numberOfLines={1}>
                      {row.sessionLabel}
                    </Text>
                  ) : null} */}
                  {row.sessionStatus ? (
                    <Text className="text-[15px] text-[#000] mt-1.5">
                      {isArabic ? "الحالة:" : "Action:"} {row.sessionStatus}
                    </Text>
                  ) : null}
                  <View className="flex-row items-center justify-between mt-1.5">
                    <Text className="text-[13px] text-[#9CA3AF]">
                      {isArabic ? "تم الإرسال في" : "Submitted on"}{" "}
                      {formatDate(row.date)}
                    </Text>
                    <StatusBadge status={row.status} />
                  </View>
                </View>
                {row.status === "pending" && (
                  <TouchableOpacity
                    onPress={() => openEdit(row)}
                    className="justify-center items-center px-3 border-l border-[#8cb8ed]"
                  >
                    <Ionicons name="create-outline" size={24} color="#2563EB" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}

          {hasMore && (
            <TouchableOpacity
              onPress={handleLoadMore}
              disabled={isLoadingMore}
              className="items-center rounded-full  bg-[#a8cbffc4] mx-12 py-4 mb-4"
            >
              {isLoadingMore ? (
                <ActivityIndicator color="#2563EB" />
              ) : (
                <Text className="text-[#2563EB] font-semibold text-sm">
                  {isArabic ? "تحميل المزيد" : "Load More"}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );

  const renderCreateForm = () => (
    <View className="px-4">
      <View className="flex-row items-center mb-3">
        <TouchableOpacity
          onPress={() => {
            resetEditForm();
            setMode("list");
          }}
        >
          <View className="flex-row items-center ">
            <Ionicons name="chevron-back" size={20} color="#2563EB" />
            <Text className="text-[16px] font-bold text-[#1F2937] ml-1">
              {isArabic ? "طلب جديد" : "New Request"}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View className="bg-white rounded-2xl shadow shadow-black/10 p-4 overflow-hidden">
        <View className="h-[3px] bg-[#2563EB] absolute top-0 left-0 right-0" />

        <Text className="text-[11px] font-semibold text-[#374151] mb-1.5">
          {isArabic ? "نوع الإجراء" : "Action Type"}
        </Text>
        <ActionChips />

        <Text className="text-[11px] font-semibold text-[#374151] mb-1.5">
          {isArabic ? "الجلسة" : "Session"}
        </Text>
        <TouchableOpacity
          onPress={() => setShowRequestSessionPicker(true)}
          className="h-[42px] border border-[#E5E7EB] rounded-xl bg-[#F9FAFB] px-3 flex-row items-center justify-between mb-3"
        >
          <Text
            className={`text-[13px] ${sessionIdLabel ? "text-[#111827]" : "text-[#9CA3AF]"}`}
            numberOfLines={1}
          >
            {sessionIdLabel || (isArabic ? "اختر جلسة" : "Select a session")}
          </Text>
          <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
        </TouchableOpacity>

        <Text className="text-[11px] font-semibold text-[#374151] mb-1.5">
          {isArabic ? "السبب" : "Reason"}
        </Text>
        <TextInput
          value={reason}
          onChangeText={setReason}
          placeholder={isArabic ? "اكتب سببك..." : "Describe your reason..."}
          placeholderTextColor="#9CA3AF"
          multiline
          textAlignVertical="top"
          className="min-h-[80px] border border-[#E5E7EB] rounded-xl bg-[#F9FAFB] px-3 pt-2.5 pb-2 text-[13px] text-[#111827] mb-4"
        />

        <TouchableOpacity
          className={`h-[44px] rounded-xl items-center justify-center ${isSubmitting ? "bg-[#93C5FD]" : "bg-[#2563EB]"}`}
          onPress={handleSubmitRequest}
          disabled={isSubmitting}
        >
          <Text className="text-white text-[13px] font-semibold">
            {isSubmitting
              ? isArabic
                ? "جارٍ الإرسال..."
                : "Submitting..."
              : isArabic
                ? "إرسال الطلب"
                : "Submit Request"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderEditForm = () => (
    <View className="px-4">
      <View>
        <TouchableOpacity
          className=""
          onPress={() => {
            resetEditForm();
            setMode("list");
          }}
        >
          <View className="flex-row items-center mb-3">
            <Ionicons name="chevron-back" size={20} color="#2563EB" />
            <Text className="text-[16px] font-bold text-[#1F2937] ml-1">
              {isArabic ? "تعديل الطلب" : "Edit Request"}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View className="bg-white rounded-2xl shadow shadow-black/10 p-4 overflow-hidden">
        <View className="h-[3px] bg-[#2563EB] absolute top-0 left-0 right-0" />

        <Text className="text-[11px] font-semibold text-[#374151] mb-1.5">
          {isArabic ? "نوع الإجراء" : "Action Type"}
        </Text>
        <ActionChips />

        <Text className="text-[11px] font-semibold text-[#374151] mb-1.5">
          {isArabic ? "السبب" : "Reason"}
        </Text>
        <TextInput
          value={reason}
          onChangeText={setReason}
          placeholder={isArabic ? "حدّث سببك..." : "Update your reason..."}
          placeholderTextColor="#9CA3AF"
          multiline
          textAlignVertical="top"
          className="min-h-[180px] border border-[#E5E7EB] rounded-xl bg-[#F9FAFB] px-3 pt-2.5 pb-2 text-[13px] text-[#111827] mb-4"
        />

        <View className="flex-row gap-3">
          <TouchableOpacity
            className={`flex-1 h-[38px] rounded-xl items-center justify-center ${isSubmitting ? "bg-[#93C5FD]" : "bg-[#2563EB]"}`}
            onPress={handleUpdateRequest}
            disabled={isSubmitting}
          >
            <Text className="text-white text-[13px] font-semibold">
              {isSubmitting ? "..." : isArabic ? "تحديث" : "Update"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 h-[38px] rounded-xl items-center justify-center bg-[##F40000]"
            onPress={handleDeleteRequest}
            disabled={isSubmitting}
          >
            <Text className="text-[#fff] text-[13px] font-semibold">
              {isArabic ? "حذف" : "Delete"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  // ── Tab 3: Session Report ────────────────────────────────────

  // const renderReportForm = () => (
  //   <View className="px-4">
  //     <Text className="text-[16px] font-bold text-[#1F2937] mb-3">
  //       {isArabic ? "تقرير الجلسة" : "Session Report"}
  //     </Text>

  //     <View className="bg-white rounded-2xl shadow shadow-black/10 p-4 overflow-hidden">
  //       <View className="h-[3px] bg-[#2563EB] absolute top-0 left-0 right-0" />

  //       <Text className="text-[11px] font-semibold text-[#374151] mb-1.5">
  //         {isArabic ? "الجلسة" : "Session"}
  //       </Text>
  //       <TouchableOpacity
  //         onPress={() => setShowSessionPicker(true)}
  //         className="h-[42px] border border-[#E5E7EB] rounded-xl bg-[#F9FAFB] px-3 flex-row items-center justify-between mb-3"
  //       >
  //         <Text
  //           className={`text-[13px] ${reportSessionLabel ? "text-[#111827]" : "text-[#9CA3AF]"}`}
  //           numberOfLines={1}
  //         >
  //           {reportSessionLabel || (isArabic ? "اختر جلسة" : "Select a session")}
  //         </Text>
  //         <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
  //       </TouchableOpacity>

  //       <Text className="text-[11px] font-semibold text-[#374151] mb-1.5">
  //         {isArabic ? "ملاحظات" : "Notes"}
  //       </Text>
  //       <TextInput
  //         value={reportNotes}
  //         onChangeText={setReportNotes}
  //         placeholder={isArabic ? "اكتب ملاحظات الجلسة (10 أحرف على الأقل)" : "Write session notes (min 10 characters)"}
  //         placeholderTextColor="#9CA3AF"
  //         multiline
  //         textAlignVertical="top"
  //         className="min-h-[80px] border border-[#E5E7EB] rounded-xl bg-[#F9FAFB] px-3 pt-2.5 pb-2 text-[13px] text-[#111827] mb-3"
  //       />

  //       <Text className="text-[11px] font-semibold text-[#374151] mb-1.5">
  //         {isArabic ? "مرفق" : "Attachment"}
  //       </Text>
  //       <TouchableOpacity
  //         onPress={handleFilePick}
  //         className="h-[42px] border border-dashed border-[#2563EB] rounded-xl bg-[#EFF6FF] flex-row items-center px-3 mb-4"
  //       >
  //         <Ionicons name="attach-outline" size={16} color="#2563EB" />
  //         <Text
  //           numberOfLines={1}
  //           className="flex-1 ml-2 text-[12px] text-[#2563EB]"
  //         >
  //           {pickedFile ? pickedFile.name : (isArabic ? "اختر ملفاً (صورة أو PDF)" : "Choose file (image or PDF)")}
  //         </Text>
  //         {pickedFile && (
  //           <TouchableOpacity onPress={() => setPickedFile(null)}>
  //             <Ionicons name="close-circle" size={16} color="#9CA3AF" />
  //           </TouchableOpacity>
  //         )}
  //       </TouchableOpacity>

  //       <TouchableOpacity
  //         className={`h-[44px] rounded-xl items-center justify-center ${isSubmitting ? "bg-[#93C5FD]" : "bg-[#2563EB]"}`}
  //         onPress={handleUploadReport}
  //         disabled={isSubmitting}
  //       >
  //         <Text className="text-white text-[13px] font-semibold">
  //           {isSubmitting ? (isArabic ? "جارٍ الرفع..." : "Uploading...") : (isArabic ? "رفع التقرير" : "Upload Report")}
  //         </Text>
  //       </TouchableOpacity>
  //     </View>
  //   </View>
  // );

  // ── Loading ──────────────────────────────────────────────────

  if (isLoading && !refreshing) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />
      </SafeAreaView>
    );
  }

  const firstName = user?.name
    ? getLocalizedName(user.name, i18n.language as "ar" | "en").split(" ")[0]
    : "";

  const TABS: { key: FilterTab; label: string }[] = [
    // { key: "change-requests", label: isArabic ? "طلب تغيير" : "Change Request" },
    // { key: "reports", label: isArabic ? "تقرير الجلسة" : "Session Report" },
  ];

  // ── Render ───────────────────────────────────────────────────

  return (
    <SafeAreaView className="flex-1 bg-[#fff]">
      <KeyboardAwareScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: tabBarHeight + 36 }}
        enableOnAndroid
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View className="px-4 pt-2 pb-2 mb-2 flex-row items-center justify-between bg-white border-b border-[#F3F4F6]">
          <View className="flex-row items-center flex-1">
            <Image
              source={require("../../assets/images/h.png")}
              resizeMode="contain"
              className="w-[88px] h-[50px] mx-3"
            />
            <View>
              <Text className="text-[13px] font-medium text-[#1F2937]">
                {getDynamicGreeting()}
                {isArabic ? "👋" : "👋"} {firstName} !
              </Text>
              <Text
                className={`text-[11px] text-[#2054aeda] ${isArabic ? "text-left" : "text-left"}`}
              >
                {formatHeaderDate()}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            className="w-[34px] h-[34px] items-center justify-center rounded-full bg-[#283f6d24]"
            onPress={() => router.push("/notifications" as any)}
          >
            <Ionicons name="notifications-outline" size={24} color="#000" />
            {unreadCount > 0 && (
              <View className="absolute top-0 right-0 bg-blue-600 rounded-full min-w-[16px] h-[16px] items-center justify-center px-[3px]">
                <Text className="text-white text-[9px] font-bold">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        {/* Tabs */}
        <View className="flex-row px-4 pt-1 pb-2 gap-2">
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              // onPress={() => {
              //   setSelectedId(null);
              //   setActiveTab(tab.key);
              //   if (tab.key === "change-requests") {
              //     resetEditForm();
              //     setMode(requestRows.length > 0 ? "list" : "create");
              //   }
              // }}
              className={`flex-1 h-[34px] rounded-full items-center justify-center ${
                activeTab === tab.key
                  ? "bg-[#2563EB]"
                  : "bg-white border border-[#E5E7EB]"
              }`}
            >
              <Text
                numberOfLines={1}
                className={`text-[10.5px] font-semibold ${
                  activeTab === tab.key ? "text-white" : "text-[#6B7280]"
                }`}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Session Picker Modal */}
        <Modal
          visible={showSessionPicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowSessionPicker(false)}
        >
          <TouchableOpacity
            className="flex-1 bg-black/40 justify-end"
            activeOpacity={1}
            onPress={() => setShowSessionPicker(false)}
          >
            <TouchableOpacity activeOpacity={1}>
              <View className="bg-white rounded-t-3xl px-4 pt-4 pb-8">
                {/* Handle bar */}
                <View className="w-10 h-1 bg-[#E5E7EB] rounded-full self-center mb-4" />

                <View className="flex-row items-center justify-between mb-4">
                  <Text className="text-[16px] font-bold text-[#1F2937]">
                    {isArabic ? "اختر جلسة" : "Select Session"}
                  </Text>
                  <TouchableOpacity onPress={() => setShowSessionPicker(false)}>
                    <Ionicons name="close" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                {todaySessions.length === 0 && upcomingSessions.length === 0 ? (
                  <View className="items-center py-8">
                    <Ionicons
                      name="calendar-outline"
                      size={40}
                      color="#D1D5DB"
                    />
                    <Text className="mt-3 text-[13px] text-[#9CA3AF]">
                      {isArabic ? "لا توجد جلسات" : "No sessions available"}
                    </Text>
                  </View>
                ) : (
                  <FlatList
                    data={[
                      ...(todaySessions.length > 0
                        ? [
                            {
                              type: "header",
                              label: isArabic ? "اليوم" : "Today",
                              id: "h-today",
                            } as any,
                          ]
                        : []),
                      ...todaySessions.map((s) => ({ ...s, type: "session" })),
                      ...(upcomingSessions.length > 0
                        ? [
                            {
                              type: "header",
                              label: isArabic ? "القادمة" : "Upcoming",
                              id: "h-upcoming",
                            } as any,
                          ]
                        : []),
                      ...upcomingSessions.map((s) => ({
                        ...s,
                        type: "session",
                      })),
                    ]}
                    keyExtractor={(item) => item.id}
                    style={{ maxHeight: 360 }}
                    renderItem={({ item }) => {
                      if (item.type === "header") {
                        return (
                          <Text className="text-[10px] font-bold text-[#6B7280] uppercase tracking-wider mb-1.5 mt-1">
                            {item.label}
                          </Text>
                        );
                      }
                      const session = item as (typeof todaySessions)[0];
                      const raw = session as any;
                      const rawTime: string = raw.start_time || session.startTime || "";
                      const time = (() => {
                        if (!rawTime) return "";
                        const [h, m] = rawTime.split(":").map(Number);
                        if (isNaN(h) || isNaN(m)) return "";
                        const ampm = h >= 12 ? "PM" : "AM";
                        const h12 = h % 12 || 12;
                        return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
                      })();
                      const rawDate: string = raw.session_date || "";
                      const dateStr = rawDate
                        ? new Date(rawDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })
                        : "";
                      const prog = session.program as any;
                      const programName =
                        prog?.title ||
                        (typeof prog?.name === "string" ? prog.name : null) ||
                        prog?.name?.[isArabic ? "ar" : "en"] ||
                        (isArabic ? "جلسة" : "Session");
                      const facilityName =
                        raw.facility?.name?.[isArabic ? "ar" : "en"] ||
                        raw.facility?.name?.en ||
                        raw.location?.name || "";
                      const clients: { first_name: string; last_name: string }[] = raw.clients ?? [];
                      const clientNames = clients.map((c) => `${c.first_name} ${c.last_name}`).join(", ");
                      const label = `${programName} · ${dateStr}${time ? " " + time : ""}`;
                      const isSelected = reportSessionId === session.id;

                      return (
                        <TouchableOpacity
                          onPress={() => {
                            setReportSessionId(session.id);
                            setReportSessionLabel(label);
                            setShowSessionPicker(false);
                          }}
                          className={`p-3 rounded-xl mb-2 ${
                            isSelected
                              ? "bg-[#EFF6FF] border border-[#2563EB]"
                              : "bg-[#F9FAFB]"
                          }`}
                        >
                          <View className="flex-row items-center">
                            <View className="flex-1">
                              <Text
                                className={`text-[13px] font-semibold ${isSelected ? "text-[#2563EB]" : "text-[#1F2937]"}`}
                                numberOfLines={1}
                              >
                                {programName}
                              </Text>
                              <Text className="text-[11px] text-[#9CA3AF] mt-0.5">
                                {dateStr}{time ? " · " + time : ""}
                              </Text>
                              {!!facilityName && (
                                <View className="flex-row items-center mt-0.5">
                                  <Ionicons name="location-outline" size={11} color="#9CA3AF" />
                                  <Text className="text-[11px] text-[#9CA3AF] ml-0.5" numberOfLines={1}>
                                    {facilityName}
                                  </Text>
                                </View>
                              )}
                              {!!clientNames && (
                                <View className="flex-row items-center mt-0.5">
                                  <Ionicons name="person-outline" size={11} color="#9CA3AF" />
                                  <Text className="text-[11px] text-[#9CA3AF] ml-0.5" numberOfLines={1}>
                                    {clientNames}
                                  </Text>
                                </View>
                              )}
                            </View>
                            {isSelected && (
                              <Ionicons name="checkmark-circle" size={18} color="#2563EB" />
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    }}
                  />
                )}
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Request Session Picker Modal */}
        <Modal
          visible={showRequestSessionPicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowRequestSessionPicker(false)}
        >
          <TouchableOpacity
            className="flex-1 bg-black/40 justify-end"
            activeOpacity={1}
            onPress={() => setShowRequestSessionPicker(false)}
          >
            <TouchableOpacity activeOpacity={1}>
              <View className="bg-white rounded-t-[40px] px-6 pt-3 pb-10 shadow-2xl">
                {/* Drag Handle */}
                <View className="w-12 h-1.5 bg-[#E5E7EB] rounded-full self-center mb-5" />

                {/* Header */}
                <View className="flex-row items-center justify-between mb-5">
                  <Text className="text-[22px] font-bold text-[#1F2937]">
                    {isArabic ? "اختر الجلسة" : "Select Session"}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowRequestSessionPicker(false)}
                    className="w-9 h-9 items-center justify-center rounded-full bg-[#F3F4F6]"
                  >
                    <Ionicons name="close" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                {todaySessions.length === 0 && upcomingSessions.length === 0 ? (
                  <View className="items-center py-10">
                    <Ionicons
                      name="calendar-outline"
                      size={44}
                      color="#D1D5DB"
                    />
                    <Text className="mt-3 text-[13px] text-[#9CA3AF]">
                      {isArabic ? "لا توجد جلسات" : "No sessions available"}
                    </Text>
                  </View>
                ) : (
                  <FlatList
                    data={[
                      ...(todaySessions.length > 0
                        ? [
                            {
                              type: "header",
                              label: isArabic ? "اليوم" : "Today",
                              id: "h-today",
                            } as any,
                          ]
                        : []),
                      ...todaySessions.map((s) => ({ ...s, type: "session" })),
                      ...(upcomingSessions.length > 0
                        ? [
                            {
                              type: "header",
                              label: isArabic ? "القادمة" : "Upcoming",
                              id: "h-upcoming",
                            } as any,
                          ]
                        : []),
                      ...upcomingSessions.map((s) => ({
                        ...s,
                        type: "session",
                      })),
                    ]}
                    keyExtractor={(item) => item.id}
                    style={{ maxHeight: 400 }}
                    renderItem={({ item }) => {
                      if (item.type === "header") {
                        return (
                          <View className="flex-row items-center gap-1.5 mb-3 mt-1">
                            <Ionicons
                              name={
                                item.id === "h-today"
                                  ? "today-outline"
                                  : "calendar-outline"
                              }
                              size={14}
                              color="#2563EB"
                            />
                            <Text className="text-[11px] font-bold text-[#6B7280] uppercase tracking-wider">
                              {item.label}
                            </Text>
                          </View>
                        );
                      }
                      const session = item as (typeof todaySessions)[0];
                      const rawTime =
                        (session as any).start_time || session.startTime || "";
                      const time = (() => {
                        if (!rawTime) return "";
                        const [h, m] = rawTime.split(":").map(Number);
                        const ampm = h >= 12 ? "PM" : "AM";
                        const hour = h % 12 || 12;
                        return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
                      })();
                      const rawDate = (session as any).session_date || "";
                      const dateStr = rawDate
                        ? new Date(rawDate + "T00:00:00").toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric" },
                          )
                        : session.scheduledAt
                          ? new Date(session.scheduledAt).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric" },
                            )
                          : "";
                      const raw2 = session as any;
                      const prog = raw2.program as any;
                      const programName =
                        prog?.title ||
                        (typeof prog?.name === "string" ? prog.name : null) ||
                        prog?.name?.[isArabic ? "ar" : "en"] ||
                        (isArabic ? "جلسة" : "Session");
                      const facilityName2 =
                        raw2.facility?.name?.[isArabic ? "ar" : "en"] ||
                        raw2.facility?.name?.en || "";
                      const clients2: { first_name: string; last_name: string }[] = raw2.clients ?? [];
                      const clientNames2 = clients2.map((c) => `${c.first_name} ${c.last_name}`).join(", ");
                      const label = `${programName} · ${dateStr}${time ? " " + time : ""}`;
                      const isSelected = sessionIdInput === session.id;

                      return (
                        <TouchableOpacity
                          onPress={() => {
                            setSessionIdInput(session.id);
                            setSessionIdLabel(label);
                            setShowRequestSessionPicker(false);
                          }}
                          className={`flex-row items-center p-4 rounded-2xl mb-3 border ${
                            isSelected
                              ? "bg-[#EFF6FF] border-[#2563EB]"
                              : "bg-[#F9FAFB] border-transparent"
                          }`}
                        >
                          {/* Icon */}
                          <View
                            className={`w-12 h-12 rounded-2xl items-center justify-center mr-4 ${
                              isSelected ? "bg-[#2563EB]" : "bg-[#E5E7EB]"
                            }`}
                          >
                            <Ionicons
                              name="calendar-outline"
                              size={22}
                              color={isSelected ? "white" : "#6B7280"}
                            />
                          </View>

                          {/* Info */}
                          <View className="flex-1">
                            <Text
                              className={`text-[14px] font-bold mb-0.5 ${isSelected ? "text-[#2563EB]" : "text-[#1F2937]"}`}
                              numberOfLines={1}
                            >
                              {programName}
                            </Text>
                            <View className="flex-row items-center gap-2">
                              {dateStr ? (
                                <View className="flex-row items-center gap-0.5">
                                  <Ionicons
                                    name="calendar-outline"
                                    size={11}
                                    color="#9CA3AF"
                                  />
                                  <Text className="text-[11px] text-[#9CA3AF]">
                                    {dateStr}
                                  </Text>
                                </View>
                              ) : null}
                              {time ? (
                                <View className="flex-row items-center gap-0.5">
                                  <Ionicons
                                    name="time-outline"
                                    size={11}
                                    color="#9CA3AF"
                                  />
                                  <Text className="text-[11px] text-[#9CA3AF]">
                                    {time}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                            {!!facilityName2 && (
                              <View className="flex-row items-center mt-0.5">
                                <Ionicons name="location-outline" size={11} color="#9CA3AF" />
                                <Text className="text-[11px] text-[#9CA3AF] ml-0.5" numberOfLines={1}>
                                  {facilityName2}
                                </Text>
                              </View>
                            )}
                            {!!clientNames2 && (
                              <View className="flex-row items-center mt-0.5">
                                <Ionicons name="person-outline" size={11} color="#9CA3AF" />
                                <Text className="text-[11px] text-[#9CA3AF] ml-0.5" numberOfLines={1}>
                                  {clientNames2}
                                </Text>
                              </View>
                            )}
                          </View>

                          {/* Checkmark */}
                          {isSelected && (
                            <View className="w-6 h-6 rounded-full bg-[#2563EB] items-center justify-center">
                              <Ionicons
                                name="checkmark"
                                size={14}
                                color="white"
                              />
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    }}
                  />
                )}
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Content */}
        <View className="pt-1">
          {activeTab === "change-requests" && (
            <>
              {mode === "list" && renderList()}
              {mode === "create" && renderCreateForm()}
              {mode === "edit" && renderEditForm()}
            </>
          )}

          {/* {activeTab === "reports" && renderReportForm()} */}
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}
