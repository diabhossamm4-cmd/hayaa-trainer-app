/**
 * Time Slot Picker Component
 * Allows picking start and end time for availability slots
 */

import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Platform } from "react-native";

interface TimeSlot {
  id: string;
  start: Date;
  end: Date;
}

interface TimeSlotPickerProps {
  slots: TimeSlot[];
  onSlotsChange: (slots: TimeSlot[]) => void;
}

export function TimeSlotPicker({ slots, onSlotsChange }: TimeSlotPickerProps) {
  const [showStartPicker, setShowStartPicker] = useState<string | null>(null);
  const [showEndPicker, setShowEndPicker] = useState<string | null>(null);

  const addSlot = () => {
    const newSlot: TimeSlot = {
      id: Date.now().toString(),
      start: new Date(),
      end: new Date(Date.now() + 60 * 60 * 1000), // 1 hour later
    };
    onSlotsChange([...slots, newSlot]);
  };

  const removeSlot = (id: string) => {
    onSlotsChange(slots.filter((slot) => slot.id !== id));
  };

  const updateSlotTime = (
    id: string,
    type: "start" | "end",
    date: Date
  ) => {
    onSlotsChange(
      slots.map((slot) =>
        slot.id === id ? { ...slot, [type]: date } : slot
      )
    );
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <View className="gap-3">
      {slots.map((slot) => (
        <View
          key={slot.id}
          className="bg-white border-2 border-gray-200 rounded-xl p-4"
        >
          <View className="flex-row items-center justify-between gap-3">
            {/* Start Time */}
            <TouchableOpacity
              onPress={() => setShowStartPicker(slot.id)}
              className="flex-1 flex-row items-center bg-gray-100 rounded-lg px-3 py-3"
            >
              <Ionicons name="time-outline" size={18} color="#6B7280" />
              <Text className="ml-2 text-gray-900 font-medium">
                {formatTime(slot.start)}
              </Text>
            </TouchableOpacity>

            <Text className="text-gray-400 font-bold">-</Text>

            {/* End Time */}
            <TouchableOpacity
              onPress={() => setShowEndPicker(slot.id)}
              className="flex-1 flex-row items-center bg-gray-100 rounded-lg px-3 py-3"
            >
              <Ionicons name="time-outline" size={18} color="#6B7280" />
              <Text className="ml-2 text-gray-900 font-medium">
                {formatTime(slot.end)}
              </Text>
            </TouchableOpacity>

            {/* Remove Button */}
            <TouchableOpacity
              onPress={() => removeSlot(slot.id)}
              className="w-10 h-10 items-center justify-center bg-red-100 rounded-lg"
            >
              <Ionicons name="trash-outline" size={18} color="#EF4444" />
            </TouchableOpacity>
          </View>

          {/* Start Time Picker */}
          {showStartPicker === slot.id && (
            <DateTimePicker
              value={slot.start}
              mode="time"
              is24Hour={false}
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(event, selectedDate) => {
                setShowStartPicker(null);
                if (selectedDate) {
                  updateSlotTime(slot.id, "start", selectedDate);
                }
              }}
            />
          )}

          {/* End Time Picker */}
          {showEndPicker === slot.id && (
            <DateTimePicker
              value={slot.end}
              mode="time"
              is24Hour={false}
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(event, selectedDate) => {
                setShowEndPicker(null);
                if (selectedDate) {
                  updateSlotTime(slot.id, "end", selectedDate);
                }
              }}
            />
          )}
        </View>
      ))}

      {/* Add Slot Button */}
      <TouchableOpacity
        onPress={addSlot}
        className="border-2 border-dashed border-blue-300 rounded-xl py-4 items-center"
      >
        <View className="flex-row items-center">
          <Ionicons name="add-circle-outline" size={20} color="#1A5CFF" />
          <Text className="ml-2 text-blue-600 font-semibold">
            Add Time Slot
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

export type { TimeSlot };
