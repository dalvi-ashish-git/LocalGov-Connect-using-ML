export const CATEGORY_TO_DEPARTMENT = {
  "Pothole and Road Damage": "Roads & Public Works",
  "Broken Road Sign": "Traffic & Transport",
  "Illegal Parking": "Traffic & Enforcement",
  "Damaged Concrete Structure": "Urban Infrastructure",
  "Damaged Electric Wires and Poles": "Electricity & Power",
  "Fallen or Dangerous Tree": "Parks & Forestry",
  "Solid Waste and Garbage": "Sanitation & Waste Management",
  "Vandalism and Graffiti": "Municipal Maintenance",
};

export function getDepartmentForCategory(category) {
  return CATEGORY_TO_DEPARTMENT[category] || "General Municipal Administration";
}
