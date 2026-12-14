/**
 * Weekday Selector Component
 * Allows selecting days of the week
 */

import { Text, TouchableOpacity, View } from "react-native";

interface WeekdaySelectorProps {
  selectedDays: string[];
  onDaysChange: (days: string[]) => void;
}

const WEEKDAYS = [
  { key: "monday", label: "Mon", fullLabel: "Monday" },
  { key: "tuesday", label: "Tue", fullLabel: "Tuesday" },
  { key: "wednesday", label: "Wed", fullLabel: "Wednesday" },
  { key: "thursday", label: "Thu", fullLabel: "Thursday" },
  { key: "friday", label: "Fri", fullLabel: "Friday" },
  { key: "saturday", label: "Sat", fullLabel: "Saturday" },
  { key: "sunday", label: "Sun", fullLabel: "Sunday" },
];

export function WeekdaySelector({
  selectedDays,
  onDaysChange,
}: WeekdaySelectorProps) {
  const toggleDay = (day: string) => {
    if (selectedDays.includes(day)) {
      onDaysChange(selectedDays.filter((d) => d !== day));
    } else {
      onDaysChange([...selectedDays, day]);
    }
  };

  return (
    <View className="flex-row flex-wrap gap-2">
      {WEEKDAYS.map((day) => {
        const isSelected = selectedDays.includes(day.key);
        return (
          <TouchableOpacity
            key={day.key}
            onPress={() => toggleDay(day.key)}
            className={`${
              isSelected ? "bg-[#1A5CFF]" : "bg-gray-200"
            } rounded-xl px-4 py-3 min-w-[70px] items-center`}
          >
            <Text
              className={`${
                isSelected ? "text-white" : "text-gray-700"
              } font-semibold text-sm`}
            >
              {day.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
