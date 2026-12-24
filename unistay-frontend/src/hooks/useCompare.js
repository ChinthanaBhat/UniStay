import { useContext } from "react";
import { CompareContext } from "../context/compareContext";

export default function useCompare() {
  return useContext(CompareContext);
}

