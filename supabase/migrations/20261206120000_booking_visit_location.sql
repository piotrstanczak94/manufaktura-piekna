alter table public.booking_requests
  add column visit_location text,
  add column travel_area text,
  add constraint booking_visit_location_valid check (
    case visit_location
      when 'mobile' then travel_area is not null and length(trim(travel_area)) between 1 and 100
      when 'studio' then travel_area is null
      else visit_location is null and travel_area is null
    end
  );
