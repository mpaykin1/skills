import math

def build_roman_arch(width, rise, spring_z, segments):
    radius = width * 0.5
    return [(radius * math.cos(math.pi - (math.pi * i / segments)), spring_z + radius * math.sin(math.pi - (math.pi * i / segments))) for i in range(segments + 1)]

def build_gothic_arch(width, rise, spring_z, segments):
    half = width * 0.5
    return [(-half + width * (i/segments), spring_z + rise * (math.sin(math.pi * (i/segments)) ** 0.65)) for i in range(segments + 1)]

def build_bengali_arch(width, rise, spring_z, segments):
    points, top, flat = [], spring_z + rise * 0.82, width * 0.18
    for i in range(segments + 1):
        x = -width * 0.5 + width * (i / segments)
        ax = abs(x)
        z = top if ax < flat else spring_z + (top - spring_z) * (math.cos(((ax - flat) / max(0.001, width * 0.5 - flat)) * math.pi * 0.5) ** 0.5)
        points.append((x, z))
    return points

def build_rajasthani_arch(width, rise, spring_z, segments):
    points = []
    for i in range(segments + 1):
        t = i / segments
        x = -width * 0.5 + width * t
        z = spring_z + rise * (math.sin(math.pi * t) ** 0.58) + rise * 0.10 * (math.sin(math.pi * 4 * t) ** 2)
        if abs(t - 0.5) < 0.08: z += rise * 0.18
        points.append((x, z))
    return points

def build_bishnupuri_arch(width, rise, spring_z, segments):
    return [(-width * 0.5 + width * (i/segments), spring_z + rise * (math.sin(math.pi * (i/segments)) ** 0.85) + rise * 0.04 * (math.cos(math.pi * 3 * (i/segments))) + rise * 0.02 * (math.cos(math.pi * 8 * (i/segments)))) for i in range(segments + 1)]

def build_mughal_arch(width, rise, spring_z, segments, cusps, cusp_depth, sharpness, shoulder_height):
    points, half, crown_zone = [], width * 0.5, 0.18
    for i in range(segments + 1):
        t = i / segments
        x = -half + width * t
        base = spring_z + rise * (math.sin(math.pi * t) ** 0.72)
        z = max(spring_z + rise * shoulder_height, base - (rise * cusp_depth * (abs(math.sin(cusps * math.pi * t)) ** sharpness)))
        center = abs(t - 0.5)
        if center < crown_zone: z += rise * 0.12 * (1 - center / crown_zone)
        points.append((x, z))
    return points

# --- NEW WORLD ARCH STYLES ---

def build_horseshoe_arch(width, rise, spring_z, segments, pinch):
    points = []
    for i in range(segments + 1):
        t = i / segments
        u = math.pi * t
        # Base semi-circle spanning the width
        x = -(width * 0.5) * math.cos(u)
        z = spring_z + rise * math.sin(u)
        # Apply the Moorish "pinch" which pushes the bottom edges inward
        bulge = math.sin(u * 2.0) * (width * pinch) 
        x -= bulge
        points.append((x, z))
    return points

def build_ogee_arch(width, rise, spring_z, segments, inflection):
    points = []
    for i in range(segments + 1):
        t = i / segments
        x = -width * 0.5 + width * t
        nx = abs(x) / (width * 0.5) 
        u = 1.0 - nx 
        
        if u < inflection:
            # Bottom convex curve
            local_u = u / inflection
            z = spring_z + (rise * 0.5) * math.sin(local_u * math.pi * 0.5)
        else:
            # Top concave curve scooping up to the apex
            local_u = (u - inflection) / (1.0 - inflection)
            z = spring_z + (rise * 0.5) + (rise * 0.5) * (1.0 - math.cos(local_u * math.pi * 0.5))
        points.append((x, z))
    return points

def build_tudor_arch(width, rise, spring_z, segments, corner_radius):
    points = []
    for i in range(segments + 1):
        t = i / segments
        x = -width * 0.5 + width * t
        nx = abs(x) / (width * 0.5)
        u = 1.0 - nx 
        
        if u < corner_radius:
            # Tight elliptical corner
            local_u = u / corner_radius
            z = spring_z + (rise * 0.4) * math.sin(local_u * math.pi * 0.5)
        else:
            # Shallow slope to the apex
            local_u = (u - corner_radius) / (1.0 - corner_radius)
            z = spring_z + (rise * 0.4) + (rise * 0.6) * (local_u ** 0.8)
        points.append((x, z))
    return points

def build_segmental_arch(width, rise, spring_z, segments):
    points = []
    # Calculates a true shallow circular segment
    R = ((width * width) / (8.0 * rise)) + (rise / 2.0)
    cy = spring_z + rise - R
    max_angle = math.asin((width * 0.5) / R)
    for i in range(segments + 1):
        t = i / segments
        angle = -max_angle + t * (2.0 * max_angle)
        x = R * math.sin(angle)
        z = cy + R * math.cos(angle)
        points.append((x, z))
    return points

def build_trefoil_arch(width, rise, spring_z, segments, lobe_size):
    points = []
    for i in range(segments + 1):
        t = i / segments
        x = -width * 0.5 + width * t
        # Base shape is gothic
        base_z = spring_z + rise * (math.sin(math.pi * t) ** 0.7)
        # Math to generate the deep 3-lobed clover cutouts (Cusps)
        bump = math.sin(3.0 * math.pi * t)
        cusp_factor = abs(bump) ** (1.0 / lobe_size)
        z = spring_z + (base_z - spring_z) * (1.0 - lobe_size + lobe_size * cusp_factor)
        points.append((x, z))
    return points

def build_lancet_arch(width, rise, spring_z, segments, sharpness):
    points = []
    exp = 0.8 / sharpness 
    for i in range(segments + 1):
        t = i / segments
        x = -width * 0.5 + width * t
        z = spring_z + rise * (math.sin(math.pi * t) ** exp)
        points.append((x, z))
    return points

def build_flat_arch(width, rise, spring_z, segments, camber):
    points = []
    for i in range(segments + 1):
        t = i / segments
        x = -width * 0.5 + width * t
        # Slight upward structural parabola
        z = spring_z + (rise * camber) * (1.0 - (2.0 * x / width)**2)
        points.append((x, z))
    return points

def build_moon_gate(width, rise, spring_z, segments):
    points = []
    R = width * 0.5
    cy = spring_z 
    # Draws a continuous 300-degree circle slung under the spring line
    start_angle = math.pi * 1.3
    end_angle = -math.pi * 0.3
    for i in range(segments + 1):
        t = i / segments
        angle = start_angle + t * (end_angle - start_angle)
        x = R * math.cos(angle)
        z = cy + R * math.sin(angle)
        points.append((x, z))
    return points

def build_corbelled_arch(width, rise, spring_z, steps):
    points = []
    step_w = (width * 0.5) / steps
    step_h = rise / steps
    
    # Left jagged steps
    for i in range(steps):
        x = -width * 0.5 + i * step_w
        z = spring_z + i * step_h
        points.append((x, z))
        points.append((x + step_w, z)) 
        
    points.append((0, spring_z + rise)) # Apex
    
    # Right jagged steps
    for i in range(steps - 1, -1, -1):
        x = width * 0.5 - i * step_w
        z = spring_z + i * step_h
        points.append((x - step_w, z))
        points.append((x, z))
        
    return points

def get_arch_profile(props):
    w, r, sz, seg, style = props.width, props.height, props.stambha_height, props.arch_segments, props.arch_style

    if style == "ROMAN": return build_roman_arch(w, r, sz, seg)
    if style == "GOTHIC": return build_gothic_arch(w, r, sz, seg)
    if style == "RAJASTHANI": return build_rajasthani_arch(w, r, sz, seg)
    if style == "BISHNUPURI": return build_bishnupuri_arch(w, r, sz, seg)
    
    # New Global Routing
    if style == "HORSESHOE": return build_horseshoe_arch(w, r, sz, seg, props.arch_horseshoe_pinch)
    if style == "OGEE": return build_ogee_arch(w, r, sz, seg, props.arch_ogee_inflection)
    if style == "TUDOR": return build_tudor_arch(w, r, sz, seg, props.arch_tudor_corner)
    if style == "SEGMENTAL": return build_segmental_arch(w, r, sz, seg)
    if style == "TREFOIL": return build_trefoil_arch(w, r, sz, seg, props.arch_trefoil_lobe_size)
    if style == "LANCET": return build_lancet_arch(w, r, sz, seg, props.arch_lancet_sharpness)
    if style == "FLAT": return build_flat_arch(w, r, sz, seg, props.arch_flat_camber)
    if style == "MOON": return build_moon_gate(w, r, sz, seg)
    if style == "CORBELLED": return build_corbelled_arch(w, r, sz, props.arch_corbel_steps)

    if style == "MUGHAL":
        cusps, depth = props.mughal_cusps_count, props.mughal_cusp_depth
        sharp, shoulder = props.mughal_cusp_sharpness, props.mughal_shoulder_height
        if props.mughal_window_style == "NAUBAT_KHANA":
            shoulder *= 0.5
            depth *= 0.8
        elif props.mughal_window_style == "THAKUR_DALAN":
            cusps = int(cusps * 1.5)
            sharp *= 1.2
        elif props.mughal_window_style == "INDO_SARACENIC":
            sharp *= 1.5
            shoulder *= 1.2
        return build_mughal_arch(w, r, sz, seg, cusps, depth, sharp, shoulder)
        
    return build_bengali_arch(w, r, sz, seg)