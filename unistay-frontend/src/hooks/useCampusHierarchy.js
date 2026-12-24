import { useEffect, useState } from "react";
import api, { errorMessage } from "../api/client";
import {
  getCachedAreas,
  getCachedCampuses,
  getCachedCities,
  getCachedDistricts,
  getCachedStates,
  setCachedAreas,
  setCachedCampuses,
  setCachedCities,
  setCachedDistricts,
  setCachedStates,
} from "../utils/campusCache";

export default function useCampusHierarchy() {
  const [states, setStates] = useState(() => getCachedStates());
  const [stateName, setStateName] = useState("");
  const [districts, setDistricts] = useState([]);
  const [districtsLoading, setDistrictsLoading] = useState(false);
  const [district, setDistrict] = useState("");
  const [cities, setCities] = useState([]);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [city, setCity] = useState("");
  const [areas, setAreas] = useState([]);
  const [areasLoading, setAreasLoading] = useState(false);
  const [area, setArea] = useState("");
  const [campuses, setCampuses] = useState([]);
  const [campusesLoading, setCampusesLoading] = useState(false);
  const [areaCenter, setAreaCenter] = useState(null);
  const [campusId, setCampusId] = useState("");
  const [campusError, setCampusError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .get("/campuses/states")
      .then((res) => {
        if (cancelled) return;
        const fresh = res.data.states || [];
        if (fresh.length > 0) {
          setStates(fresh);
          setCachedStates(fresh);
        }
      })
      .catch((err) => {
        if (!cancelled && getCachedStates().length === 0) {
          setCampusError(errorMessage(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!stateName) return undefined;
    let cancelled = false;
    api
      .get("/campuses/districts", { params: { state: stateName } })
      .then((res) => {
        if (cancelled) return;
        const fresh = res.data.districts || [];
        if (fresh.length > 0) {
          setDistricts(fresh);
          setCachedDistricts(stateName, fresh);
        }
        setCampusError("");
      })
      .catch((err) => {
        if (!cancelled && getCachedDistricts(stateName).length === 0) {
          setCampusError(errorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) setDistrictsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [stateName]);

  useEffect(() => {
    if (!district) return undefined;
    let cancelled = false;
    api
      .get("/campuses/cities", { params: { state: stateName, district } })
      .then((res) => {
        if (cancelled) return;
        const fresh = res.data.cities || [];
        if (fresh.length > 0) {
          setCities(fresh);
          setCachedCities(fresh, stateName, district);
        }
        setCampusError("");
      })
      .catch((err) => {
        if (!cancelled && getCachedCities(stateName, district).length === 0) {
          setCampusError(errorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) setCitiesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [stateName, district]);

  useEffect(() => {
    if (!city) return undefined;
    let cancelled = false;
    api
      .get("/campuses/areas", { params: { state: stateName, district, city } })
      .then((res) => {
        if (cancelled) return;
        const fresh = res.data.areas || [];
        if (fresh.length > 0) {
          setAreas(fresh);
          setCachedAreas(city, fresh);
        }
        setCampusError("");
      })
      .catch((err) => {
        if (!cancelled && getCachedAreas(city).length === 0) {
          setCampusError(errorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) setAreasLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [stateName, district, city]);

  useEffect(() => {
    if (!city) return undefined;
    let cancelled = false;
    api
      .get("/campuses", { params: { state: stateName, district, city, area } })
      .then((res) => {
        if (cancelled) return;
        const nextCampuses = res.data.campuses || [];
        const nextCenter = res.data.areaCenter || null;
        if (nextCampuses.length > 0 || nextCenter) {
          setCampuses(nextCampuses);
          setAreaCenter(nextCenter);
          setCachedCampuses(city, area, { campuses: nextCampuses, areaCenter: nextCenter });
        }
        setCampusError("");
      })
      .catch((err) => {
        const instant = getCachedCampuses(city, area);
        if (!cancelled && instant.campuses.length === 0 && !instant.areaCenter) {
          setCampusError(errorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) setCampusesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [stateName, district, city, area]);

  function handleStateChange(next) {
    const instantDistricts = next ? getCachedDistricts(next) : [];
    setStateName(next);
    setDistrict("");
    setDistricts(instantDistricts);
    setDistrictsLoading(Boolean(next) && instantDistricts.length === 0);
    setCity("");
    setCities([]);
    setCitiesLoading(false);
    setArea("");
    setAreas([]);
    setAreasLoading(false);
    setCampusId("");
    setCampuses([]);
    setCampusesLoading(false);
    setAreaCenter(null);
    setCampusError("");
  }

  function handleDistrictChange(next) {
    const instantCities = next ? getCachedCities(stateName, next) : [];
    setDistrict(next);
    setCity("");
    setCities(instantCities);
    setCitiesLoading(Boolean(next) && instantCities.length === 0);
    setArea("");
    setAreas([]);
    setAreasLoading(false);
    setCampusId("");
    setCampuses([]);
    setCampusesLoading(false);
    setAreaCenter(null);
    setCampusError("");
  }

  function handleCityChange(next) {
    const instantAreas = next ? getCachedAreas(next) : [];
    const instantCampuses = next ? getCachedCampuses(next, "") : { campuses: [], areaCenter: null };
    setCity(next);
    setArea("");
    setAreas(instantAreas);
    setAreasLoading(Boolean(next) && instantAreas.length === 0);
    setCampusId("");
    setCampuses(instantCampuses.campuses);
    setAreaCenter(instantCampuses.areaCenter);
    setCampusesLoading(Boolean(next) && instantCampuses.campuses.length === 0);
    setCampusError("");
  }

  function handleAreaChange(next) {
    const instant = city ? getCachedCampuses(city, next) : { campuses: [], areaCenter: null };
    setArea(next);
    setCampusId("");
    setCampuses(instant.campuses);
    setAreaCenter(instant.areaCenter);
    setCampusesLoading(Boolean(city) && instant.campuses.length === 0 && !instant.areaCenter);
    setCampusError("");
  }

  function selectQuickLocation({ state: s, district: d, city: c }) {
    const instantDistricts = getCachedDistricts(s);
    const instantCities = getCachedCities(s, d);
    const instantAreas = getCachedAreas(c);
    const instantCampuses = getCachedCampuses(c, "");
    setStateName(s);
    setDistricts(instantDistricts);
    setDistrictsLoading(instantDistricts.length === 0);
    setDistrict(d);
    setCities(instantCities);
    setCitiesLoading(instantCities.length === 0);
    setCity(c);
    setArea("");
    setAreas(instantAreas);
    setAreasLoading(instantAreas.length === 0);
    setCampusId("");
    setCampuses(instantCampuses.campuses);
    setAreaCenter(instantCampuses.areaCenter);
    setCampusesLoading(instantCampuses.campuses.length === 0);
    setCampusError("");
  }

  function resetHierarchy() {
    handleStateChange("");
  }

  return {
    states,
    stateName,
    districts,
    districtsLoading,
    district,
    cities,
    citiesLoading,
    city,
    areas,
    areasLoading,
    area,
    campuses,
    campusesLoading,
    areaCenter,
    campusId,
    campusError,
    setCampusId,
    handleStateChange,
    handleDistrictChange,
    handleCityChange,
    handleAreaChange,
    selectQuickLocation,
    resetHierarchy,
  };
}
